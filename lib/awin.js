import { gunzipSync } from "node:zlib";

const PUBLISHER_ID = "3201924";
// Verified Italian and EU feeds chosen in Pricely's Awin account.
const APPROVED_MERCHANTS = new Set(["114868","75108","52653","116969","107524"]);
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_INFLATED = 90 * 1024 * 1024;
const MAX_PER_CATEGORY = 45;
let cache = { expiresAt:0, offers:[] };
let running;

export function awinConfigured() {
  return Boolean(process.env.AWIN_PRODUCT_FEED_URL || process.env.AWIN_EXTRA_FEED_URL);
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
function categoryOf(row,title){
  const t=title.toLowerCase();
  if(clean(row.merchant_id)==="116969")return "Bellezza e cura persona";
  if(clean(row.merchant_id)==="107524")return "Casa e cucina";
  // Product name takes priority over an unreliable merchant taxonomy or brand name.
  if(/\b(sandalo|sandali|sneakers|sneaker|stivali|stivaletto|scarpa|scarpe|mocassino|mocassini|abito|abiti|vestito|pantalone|pantaloni|gonna|gonne|jeans|camicia|camicie|maglia|maglione|giacca|giacche|cappotto|borsa|borse|pochette|ombrello|ombrelli|felpa|canotta|blusa|top|t-shirt|decollete|décolleté|ciabatta|ciabatte|calzature|abbigliamento)\b/i.test(t))return "Moda";
  if(/\b(smartphone|iphone|televisore|tv|oled|qled|cuffie|speaker|tablet|cellulare|auricolari|airpods)\b/.test(t))return "Elettronica";
  if(/\b(notebook|laptop|computer|monitor|stampante|ssd|mouse|tastiera|router)\b/.test(t))return "Informatica";
  if(/\b(friggitrice|aspirapolvere|forno|lavatrice|frullatore|pentola|padella|arredo)\b/.test(t))return "Casa e cucina";
  if(/\b(bici|ciclismo|fitness|running|palestra|mtb|escursione|trekking)\b/.test(t))return "Sport e tempo libero";
  if(/\b(profumo|crema|shampoo|rasoio|spazzolino|cosmetici)\b/.test(t))return "Bellezza e cura persona";
  if(/\b(giocattoli|lego|puzzle|playmobil|bambola|bambole)\b/.test(t))return "Giochi e giocattoli";
  if(/\b(pneumatico|pneumatici|dashcam|casco moto|accessori auto|ricambi auto)\b/.test(t))return "Auto e moto";
  // This connected retailer's verified catalog is footwear and fashion.
  if(clean(row.merchant_id)==="114868"||clean(row.merchant_id)==="52653"||clean(row.merchant_id)==="75108")return "Moda";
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
export function normalizeFeed(text, now=new Date().toISOString()){
  const rows=csvRows(text.replace(/^\ufeff/,""));
  const head=rows.next().value?.map(v=>clean(v).toLowerCase());
  if(!head?.includes("aw_deep_link")||!head.includes("product_name")||!head.includes("merchant_id"))throw new Error("Formato feed Awin non riconosciuto");
  const groups=new Map();
  for(const cells of rows){
    if(cells.length!==head.length)continue;
    const r=Object.fromEntries(head.map((k,i)=>[k,cells[i]]));
    const merchantId=clean(r.merchant_id),merchant=clean(r.merchant_name),title=clean(r.product_name).replace(/<[^>]*>/g,"").trim();
    if(!APPROVED_MERCHANTS.has(merchantId)||!merchant||!title||/aliexpress|temu|shein|wish\.com|banggood|geekbuying|dhgate/i.test(merchant))continue;
    if(clean(r.currency).toUpperCase()!=="EUR")continue;
    // Guenda: only recognisable cosmetic / personal care products, never supplements or medicines.
    if(merchantId==="116969"){
      const taxonomy=[r.category_name,r.merchant_category,r.merchant_product_category_path,title].join(" ");
      if(/integrator|nutraceutic|farmac|medicinal|capsul|compress|pastigli|vitamin|melatonin|dimagrant|dietet|spray nasale|prescrizion|sesso|intim[oa]|CBD|cannab|dispositiv[oi] medic|antibiot|omeopati|probiotic|fermenti|dolore|antidolor|test diagnost|siringa/i.test(taxonomy))continue;
      if(!/cosmetic|cosmesi|skincare|trucco|make.?up|profum|shampoo|bagnoschiuma|detergente viso|crema (?:viso|corpo|mani|idratante|solare)|siero viso|mascara|rossetto|fondotinta|ombretto|smalto|deodorante|balsamo (?:capelli|labbra)|gel doccia|solare|contorno occhi/i.test(title))continue;
    }
    // Dowinx direct EU store: home/office furniture, not electronics.
    if(merchantId==="107524"&&!/\b(sedia|sedie|poltrona|poltrone|chair|chairs|scrivania|scrivanie|desk|desks|sgabello|seduta)\b/i.test(title))continue;
    if(/^(0|no|false)$/i.test(clean(r.in_stock))||/^(0|no|false)$/i.test(clean(r.is_for_sale))||/out.of.stock|esaurit|non disponibil|sold out|unavailable/i.test(clean(r.stock_status)))continue;
    if(/(?:adulti|adult toys|sex toy|pornograf|tabacco|sigarett|pistola|munizion|farmaco|medicinale)/i.test([r.category_name,r.merchant_category,title].join(" ")))continue;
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
    const category=categoryOf(r,title);
    const offer={id:"awin:"+merchantId+":"+id,title:title.slice(0,250),price:current,oldPrice,discount,referenceLabel:previous>current?"Prezzo originale indicato dal negozio":"Prezzo di listino consigliato",image,imageFallback,familyKey,merchant,merchantUrl,category,source:"Awin",sourceMode:"awin",observedAt:now};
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
  const urls=[...new Set([process.env.AWIN_PRODUCT_FEED_URL,process.env.AWIN_EXTRA_FEED_URL].filter(Boolean))];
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
