import { gunzipSync } from "node:zlib";
import {HOUSEHOLD_CATEGORY,isHouseholdConsumable} from "./household.js";
import {PET_FOOD_CATEGORY,isPetFood} from "./petFood.js";
import {recurringCategory} from "./recurring.js";

const PUBLISHER_ID = "3201924";
// Italian national retail chains with physical shops and verified Awin program IDs.
// Membership must separately be confirmed in the publisher dashboard.
const CHAIN_PROGRAMS = new Map([
  ["10139", {name:"Unieuro", aliases:["unieuro"], category:null}],
  ["18529", {name:"MediaWorld", aliases:["mediaworld","media world"], category:null}],
  ["16259", {name:"Cisalfa Sport", aliases:["cisalfa sport","cisalfa"], category:"Sport e tempo libero"}],
  ["29895", {name:"Toys Center", aliases:["toys center","toyscenter"], category:"Giochi e giocattoli"}],
  ["37020", {name:"OVS", aliases:["ovs"], category:"Moda"}],
  ["16713", {name:"Pinalli", aliases:["pinalli"], category:"Bellezza e cura persona"}],
]);
function joinedChainIds() {
  return new Set(String(process.env.AWIN_JOINED_CHAIN_IDS||"").split(/[\s,;]+/).filter(id=>CHAIN_PROGRAMS.has(id)));
}
function chainUrls() {
  return [...new Set([process.env.AWIN_CHAIN_FEED_URL,process.env.AWIN_CHAIN_EXTRA_FEED_URL].filter(Boolean))];
}
function merchantChain(id,name,joined) {
  const chain=CHAIN_PROGRAMS.get(id);
  const normalized=String(name||"").trim().toLowerCase().replace(/\s+/g," ").replace(/\s+(?:it|italia|italy)$/,"");
  return chain&&joined.has(id)&&chain.aliases.includes(normalized)?chain:null;
}
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_INFLATED = 90 * 1024 * 1024;
const MAX_PER_CATEGORY = 45;
let cache = { expiresAt:0, offers:[] };
let running;

export function awinConfigured() {
  return chainUrls().length>0 && joinedChainIds().size>0;
}

// CSV quoted cells and embedded newlines; delimiter is comma (configured in Awin).
export function* csvRows(text) {
  let row=[], cell="", quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"' && text[i+1]==='"'){cell+='"';i++;}
      else if(c==='"')quoted=false;
      else cell+=c;
    }else if(c==='"' && !cell){quoted=true;}
    else if(c===','){row.push(cell);cell="";}
    else if(c==='\n' || c==='\r'){
      if(c==='\r'&&text[i+1]==='\n')i++;
      row.push(cell);if(row.some(v=>v!==""))yield row;row=[];cell="";
    }else cell+=c;
  }
  if(quoted)throw new Error("CSV incompleto");
  if(cell||row.length){row.push(cell);yield row;}
}
const clean = v => String(v ?? "").trim();
function amount(v){
  let s=clean(v).replace(/(?:EUR|€)/gi,"").replace(/\s/g,"");
  if(/^\d+,\d{1,2}$/.test(s))s=s.replace(",",".");
  return /^\d+(?:\.\d{1,2})?$/.test(s)?Number(s):NaN;
}
function httpUrl(raw){
  try{const u=new URL(clean(raw));return u.protocol==="https:"&&!u.username&&!u.password?u:null;}catch{return null;}
}
function trackingLink(raw,merchant){
  const u=httpUrl(raw);
  if(!u||!["www.awin1.com","awin1.com"].includes(u.hostname))return "";
  if((u.searchParams.get("awinaffid")||u.searchParams.get("a"))!==PUBLISHER_ID)return "";
  if((u.searchParams.get("awinmid")||u.searchParams.get("m"))!==merchant)return "";
  return u.href;
}
function categoryOf(row,title,chain){
  const t=title.toLowerCase();
  if(isPetFood(title))return PET_FOOD_CATEGORY;
  if(isHouseholdConsumable(title))return HOUSEHOLD_CATEGORY;
  const recurring=recurringCategory(title);
  if(recurring)return recurring;
  if(chain.category)return chain.category;
  // Product name takes priority over an unreliable merchant taxonomy or brand name.
  if(/\b(sandalo|sandali|sneakers|sneaker|stivali|stivaletto|scarpa|scarpe|mocassino|mocassini|abito|abiti|vestito|pantalone|pantaloni|gonna|gonne|jeans|camicia|camicie|maglia|maglione|giacca|giacche|cappotto|borsa|borse|pochette|ombrello|ombrelli|felpa|canotta|blusa|top|t-shirt|decollete|décolleté|ciabatta|ciabatte|calzature|abbigliamento)\b/i.test(t))return "Moda";
  if(/\b(smartphone|iphone|televisore|tv|oled|qled|cuffie|speaker|tablet|cellulare|auricolari|airpods)\b/.test(t))return "Elettronica";
  if(/\b(notebook|laptop|computer|monitor|stampante|ssd|mouse|tastiera|router)\b/.test(t))return "Informatica";
  if(/\b(friggitrice|aspirapolvere|forno|lavatrice|frullatore|pentola|padella|arredo)\b/.test(t))return "Casa e cucina";
  if(/\b(bici|ciclismo|fitness|running|palestra|mtb|escursione|trekking)\b/.test(t))return "Sport e tempo libero";
  if(/\b(profumo|crema|shampoo|rasoio|spazzolino|cosmetici)\b/.test(t))return "Bellezza e cura persona";
  if(/\b(giocattoli|lego|puzzle|playmobil|bambola|bambole)\b/.test(t))return "Giochi e giocattoli";
  if(/\b(pneumatico|pneumatici|dashcam|casco moto|accessori auto|ricambi auto)\b/.test(t))return "Auto e moto";
  const c=[row.category_name,row.merchant_category,row.merchant_product_category_path].join(" ").toLowerCase();
  if(/elettronica|telefonia|telefoni/.test(c))return "Elettronica";
  if(/computer|informatica/.test(c))return "Informatica";
  if(/casa e giardinaggio|casa e cucina|elettrodomestic/.test(c))return "Casa e cucina";
  if(/moda|abbigliamento|fashion/.test(c))return "Moda";
  if(/salute e bellezza|cosmetic|beauty/.test(c))return "Bellezza e cura persona";
  if(/sport|fitness/.test(c))return "Sport e tempo libero";
  if(/giocattoli|giochi/.test(c))return "Giochi e giocattoli";
  if(/veicoli|ricambi auto|auto e moto/.test(c))return "Auto e moto";
  return "Altre occasioni";
}
export function productFamily(merchantId,title){
  const normalized=clean(title).toLowerCase().normalize("NFKC").replace(/\s+/g," ").trim();
  // Product codes supplied by the store identify the same model across colours/sizes.
  const model=normalized.match(/^([a-z]{1,6}\d{2,}[a-z0-9]*)\s*[-–—]\s*/i)?.[1];
  return merchantId+":"+(model?"model:"+model:"title:"+normalized);
}
export function normalizeFeed(text, now=new Date().toISOString(), joined=joinedChainIds()){
  const rows=csvRows(text.replace(/^\ufeff/,""));
  const head=rows.next().value?.map(v=>clean(v).toLowerCase());
  if(!head?.includes("aw_deep_link")||!head.includes("product_name")||!head.includes("merchant_id"))throw new Error("Formato feed Awin non riconosciuto");
  const groups=new Map();
  for(const cells of rows){
    if(cells.length!==head.length)continue;
    const r=Object.fromEntries(head.map((k,i)=>[k,cells[i]]));
    const merchantId=clean(r.merchant_id),merchant=clean(r.merchant_name),title=clean(r.product_name).replace(/<[^>]*>/g,"").trim();
    const chain=merchantChain(merchantId,merchant,joined);
    if(!chain||!title)continue;
    if(clean(r.currency).toUpperCase()!=="EUR")continue;
    // Beauty chains may carry supplements and other non-cosmetic items: retain only personal care.
    if(chain.category==="Bellezza e cura persona"&&!isHouseholdConsumable(title)){
      const taxonomy=[r.category_name,r.merchant_category,r.merchant_product_category_path,title].join(" ");
      if(/integrator|nutraceutic|farmac|medicinal|capsul|compress|pastigli|vitamin|melatonin|dimagrant|dietet|spray nasale|prescrizion|sesso|intim[oa]|CBD|cannab|dispositiv[oi] medic|antibiot|omeopati|probiotic|fermenti|dolore|antidolor|test diagnost|siringa/i.test(taxonomy))continue;
    }
    if(/^(0|no|false)$/i.test(clean(r.in_stock))||/^(0|no|false)$/i.test(clean(r.is_for_sale))||/out.of.stock|esaurit|non disponibil|sold out|unavailable/i.test(clean(r.stock_status)))continue;
    if((/\badulti\b/i.test(title)&&!isPetFood(title))||/(?:adult toys|sex toy|pornograf|tabacco|sigarett|pistola|munizion|farmaco|medicinale)/i.test([r.category_name,r.merchant_category,title].join(" ")))continue;
    const current=amount(r.search_price),previous=amount(r.product_price_old),rrp=amount(r.rrp_price);
    const oldPrice=previous>current?previous:rrp>current?rrp:NaN;
    if(!(current>0)||!(oldPrice>current))continue;
    const discount=Math.round((1-current/oldPrice)*100);
    if(!(discount>0&&discount<100))continue;
    const merchantUrl=trackingLink(r.aw_deep_link,merchantId);
    if(!merchantUrl)continue;
    const id=clean(r.aw_product_id)||clean(r.merchant_product_id);
    if(!id)continue;
    const merchantImage=httpUrl(r.merchant_image_url)?.href||"";
    const awinImage=httpUrl(r.aw_image_url)?.href||"";
    const image=merchantImage||awinImage;
    if(!image)continue;
    const imageFallback=merchantImage&&awinImage!==merchantImage?awinImage:"";
    const familyKey=productFamily(merchantId,title);
    const category=categoryOf(r,title,chain);
    const offer={id:"awin:"+merchantId+":"+id,title:title.slice(0,250),price:current,oldPrice,discount,referenceLabel:previous>current?"Prezzo originale indicato dal negozio":"Prezzo di listino consigliato",image,imageFallback,familyKey,merchant:chain.name,merchantUrl,category,source:"Awin",sourceMode:"awin",observedAt:now};
    const list=groups.get(category)||[];
    const same=list.findIndex(x=>x.id===offer.id||x.familyKey===offer.familyKey);
    if(same>=0){const old=list[same];const better=offer.discount>old.discount||(offer.discount===old.discount&&offer.oldPrice-offer.price>old.oldPrice-old.price);if(!better)continue;list.splice(same,1);}
    list.push(offer);list.sort((a,b)=>b.discount-a.discount||(b.oldPrice-b.price)-(a.oldPrice-a.price));if(list.length>MAX_PER_CATEGORY)list.pop();
    groups.set(category,list);
  }
  return [...groups.values()].flat().sort((a,b)=>b.discount-a.discount);
}
async function downloadFeed(rawUrl){
  const url=httpUrl(rawUrl);
  if(!url||url.hostname!=="productdata.awin.com"||!url.pathname.startsWith("/datafeed/download/apikey/"))throw new Error("Configurazione feed non valida");
  const response=await fetch(url.href,{signal:AbortSignal.timeout(24000),headers:{Accept:"text/csv, application/gzip, application/octet-stream"}});
  if(!response.ok||!response.body)throw new Error("Feed Awin non disponibile (HTTP "+response.status+")");
  const reader=response.body.getReader(), chunks=[];let total=0;
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      total+=value.byteLength;if(total>MAX_BYTES){await reader.cancel();throw new Error("Feed Awin troppo grande");}
      chunks.push(Buffer.from(value));
    }
  }finally{reader.releaseLock();}
  let bytes=Buffer.concat(chunks,total);
  if(bytes[0]===0x1f&&bytes[1]===0x8b)bytes=gunzipSync(bytes,{maxOutputLength:MAX_INFLATED});
  if(bytes.length>MAX_INFLATED)throw new Error("Feed Awin troppo grande");
  return normalizeFeed(bytes.toString("utf8"));
}
export async function fetchAwinOffers(){
  if(!awinConfigured())return [];
  if(cache.expiresAt>Date.now())return cache.offers;
  if(running)return running;
  const urls=chainUrls();
  running=Promise.allSettled(urls.map(downloadFeed)).then(results=>{
    const successful=results.filter(result=>result.status==="fulfilled");
    if(!successful.length)throw new Error("Nessun catalogo Awin disponibile");
    const groups=new Map();
    const seen=new Set();
    for(const offer of successful.flatMap(result=>result.value).sort((a,b)=>b.discount-a.discount||(b.oldPrice-b.price)-(a.oldPrice-a.price))){
      const list=groups.get(offer.category)||[];
      if(list.length>=MAX_PER_CATEGORY||seen.has(offer.id)||seen.has(offer.familyKey))continue;
      seen.add(offer.id);seen.add(offer.familyKey);list.push(offer);groups.set(offer.category,list);
    }
    const offers=[...groups.values()].flat().sort((a,b)=>b.discount-a.discount);
    cache={expiresAt:Date.now()+5*60*1000,offers};
    return offers;
  }).finally(()=>{running=undefined});
  return running;
}
