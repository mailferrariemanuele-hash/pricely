import {HOUSEHOLD_CATEGORY,isHouseholdConsumable} from "./household.js";
import {PET_FOOD_CATEGORY,isPetFood} from "./petFood.js";
import {recurringCategory} from "./recurring.js";
const CHANNELS = [
  "amazonofferte3",
  "true40offerte",
  "true40_tech",
  "true40_home",
  "true40_spesa",
  "true40_sport_hobby",
  "offertepuntotech",
  "casaofferte",
  "canaleoffertetecnologia",
  "googlehomeitaliachannel",
  "pricechangetrovofferte",
  "offertetostetop",
  "PianetaDeals",
  "ultimaofferta",
  "topdealsitalia",
  "techdeals_italia",
  "offerte_casa",
  "offertecasaita",
  "offertepuntocasa",
];
// Additional household channels: ingest only replenishable household items.
const HOUSEHOLD_CHANNELS = new Set(["offertecasaita","offertepuntocasa"]);
const MAX_AGE_MS=48*60*60*1000;
const SHORT_HOSTS=new Set(["amzn.to","www.amzn.to","amzlink.to","www.amzlink.to","ofclub.click","www.ofclub.click","tidd.ly","www.tidd.ly"]);
const AMAZON_HOSTS=new Set(["amazon.it","www.amazon.it"]);
const REQUEST_HEADERS={Accept:"text/html","User-Agent":"Pricely/1.0 (public offer discovery)"};
let cache={at:0,signals:[],channels:0};let pending;
function decode(value=""){return String(value).replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&nbsp;/g," ").replace(/&#(\d{1,7});/g,(_,n)=>Number(n)<=0x10ffff?String.fromCodePoint(Number(n)):"").replace(/&#x([\da-f]{1,6});/gi,(_,n)=>parseInt(n,16)<=0x10ffff?String.fromCodePoint(parseInt(n,16)):"");}
function plain(value=""){return decode(value.replace(/<br\s*\/?>|<\/p>/gi,"\n").replace(/<[^>]+>/g," ")).replace(/[\u200b\uFEFF]/g,"").replace(/[ \t]+/g," ").replace(/\n\s*/g,"\n").trim();}
function urlOf(raw){try{const u=new URL(decode(raw));return u.protocol==="https:"&&!u.username&&!u.password&&!u.port?u:null;}catch{return null;}}
export function asinFrom(raw){const u=urlOf(raw);if(!u||!AMAZON_HOSTS.has(u.hostname))return "";const a=u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:\/|$)/i)?.[1];return a?a.toUpperCase():"";}
function categoryFor(title) {
  const t = title.toLowerCase();
  if(isPetFood(title))return PET_FOOD_CATEGORY;
  if(isHouseholdConsumable(title))return HOUSEHOLD_CATEGORY;
  const recurring=recurringCategory(title);
  if(recurring)return recurring;
  if(/\b(?:scarpe|calzature)\b/.test(t)&&/\b(?:running|trail|trekking|sportive|puma|nike|adidas|asics|salomon|new balance|saucony)\b/.test(t))return "Sport e tempo libero";
  if(/\b(?:borracci[ae]|trekking|escursionismo|campeggio|sacco a pelo|tenda da campeggio|zaino da montagna|scarpe da corsa|attrezzi fitness|racchett[ae]|sportstyle)\b/.test(t))return "Sport e tempo libero";
  if(/\b(?:gioc[oi] (?:da tavolo|di società|di strategia)|cosmolancer)\b/.test(t))return "Giochi e giocattoli";
  if(/\b(?:avviatore|avviamento|booster)\b.*\b(?:auto|batteria|veicol[oi])\b|\b(?:vivavoce|supporto|caricatore|caricabatterie)\b.*\bauto\b|\b(?:dashcam|dash cam|autoradio|tappetini auto|kit emergenza auto|compressore pneumatici)\b/.test(t))return "Auto e moto";
  if(/\b(?:ferro da stiro|stiratrice|ferro a vapore)\b/.test(t))return "Casa e cucina";
  if(/\b(?:galaxy z flip|galaxy z fold|custodia.*(?:galaxy|iphone)|cover.*(?:galaxy|iphone))\b/.test(t))return "Elettronica";
  if(/\b(?:baby monitor|smartwatch|galaxy watch|apple watch|echo dot|videocamera|telecamera)\b/.test(t))return "Elettronica";
  if(/\b(?:videogioc[hio]+|lego|peluche|giocattol\w*|giochi da tavolo|risiko|monopoly|ps5|ps4|xbox|nintendo switch)\b/.test(t)&&!/\b(?:console|controller|cuffie|monitor)\b/.test(t))return "Giochi e giocattoli";
  if(/\b(?:dashcam|dash cam|booster\s+di\s+emergenza|pneumatic\w*|autoradio|casco moto|accessor\w* auto|motocicl\w*)\b/.test(t))return "Auto e moto";
  if (/smartphone|iphone|samsung galaxy|xiaomi|tablet|televis|\btv\b|oled|qled|soundbar|cuffie|auricolari|altoparlanti|speaker|microfono|fotocamera|smartwatch|console|playstation|xbox|nintendo/.test(t)) return "Elettronica";
  if (/notebook|laptop|computer|pc desktop|monitor|stampante|ssd|hard.?disk|ram |scheda video|router|modem|tastiera|mouse|nas |informatica/.test(t)) return "Informatica";
  if (/aspirapolvere|robot aspir|friggitrice|air fryer|macchina caff|caffettiera|frullatore|forno|microonde|pentole|padelle|utensili cucina|lenzuola|asciugamani|lampad|arred|casa|pulizia|detersiv|lavatrice|lavastoviglie/.test(t)) return "Casa e cucina";
  if (/profumo|crema|shampoo|make.?up|rasoio|spazzolino|skincare|beauty|trucchi|capelli|epilatore|cura del corpo/.test(t)) return "Bellezza e cura persona";
  if (/puma|nike|adidas|under armour|scarpe running|scarpe sportive|abbigliamento sportivo|maglia tecnica|pantaloncini sport|leggings/.test(t)) return "Sport e tempo libero";
  if (/scarpe|sneaker|maglia|maglione|pantalon|giacca|felpa|camicia|vestito|borsa|zaino|orologio|abbigliamento|moda|jeans|calvin klein|tommy hilfiger|levi.s/.test(t)) return "Moda";
  if (/bici|bicicletta|ciclismo|ciclocomputer|mtb|palestra|fitness|running|sport|manubri|tapis roulant|pallone|scarpe running/.test(t)) return "Sport e tempo libero";
  if (/lego|giocattol|bambol|puzzle|giochi da tavolo|playmobil|modellino/.test(t)) return "Giochi e giocattoli";
  if (/auto|automobil|moto|casco|interfono|motocicl|pneumatic|dash cam|caricabatterie auto|accessori auto/.test(t)) return "Auto e moto";
  if (/utensil|avvitatore|trapano|idropul|fai da te|compressore|cacciavite|chiavi a bussola/.test(t)) return "Casa e cucina";
  return "Altre occasioni";
}
function safeTitle(value){
  const t=plain(value).replace(/^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\s!*-]+/u,"").replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D]+$/u,"").replace(/^(?:sabato|domenica|lunedì|martedì|mercoledì|giovedì|venerdì)\s+(?:mattina\s+che\s+comincia\s+con\s+il\s+buongiorno[^\n]*?\be\s+con|con)\s+/i,"").trim();
  if(t.length<8||t.length>155||/[:：]\s*$/.test(t)||/\b(?:consiglia|consigliato|segnala|presenta|suggerisce|segnalazione)\b$/i.test(t)||/^(?:super\s*(?:deal|prezzo|promo)|top\s*(?:deal|prezzo|promo)|deal del giorno|imperdibile|rovina prezzo|occasionissima|affare|segnalazione|novità|buongiorno|buonasera|vai al|scopri|approfitta|ultimi pezzi|spedizione|prezzo bomba|solo oggi)\b/i.test(t)||/\b(?:con coach personale|clicca qui|aggiungi al carrello|fino a esaurimento|in regalo)\b/i.test(t)||/https?:|www\.|€|\b(?:invece di|acquista ora|prezzo|risparmio|sconto|offerte|telegram|codice sconto|coupon|guadagn|clicca|amazon prime)\b/i.test(t)||/^amazon\s*$/i.test(t))return "";
  if(/\b(?:pistola|munizion|coltello|tabacco|sigarett|svapo|dieta|integrator|dimagrant|farmac|medicinal|test gravidanza|sex toy|pornograf|cannabis|cbd|alcol|whisky|vodka|birra)\b/i.test(t))return "";
  if(/\badulti\b/i.test(t)&&!isPetFood(t))return "";
  return t;
}
// Read prices only from explicitly associated amounts in the same post.
const AMOUNT="(?:\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d{1,6}(?:[.,]\\d{1,2})?)";
const MONEY="(?:€\\s*)?("+AMOUNT+")\\s*(?:€|EUR)?";
function euro(raw){
  const n=String(raw).trim().replace(/\s/g,"");
  const x=n.includes(",")?Number(n.replace(/\./g,"").replace(",",".")):/^\d{1,3}(?:\.\d{3})+$/.test(n)?Number(n.replace(/\./g,"")):Number(n);
  return Number.isFinite(x)&&x>0?Math.round(x*100)/100:0;
}
export function reportedPricePair(text,html=""){
  const t=String(text).replace(/\u00a0/g," ");
  const current="(?:ora|oggi|adesso|prezzo\\s+(?:attuale|scontato|in\\s+offerta)|prezzo|a\\s+soli|lo\\s+paghi)";
  const reference="(?:prima|prezzo\\s+(?:originale|precedente|consigliato|iniziale|di\\s+listino|di\\s+riferimento)|listino|era)";
  const gap="[\\s|,;:()\\-–→➡️✅❌☑️💰🔥💸🛒]+";
  const patterns=[
    [MONEY+"\\s*(?:invece\\s+di|anzich[eéè]|al\\s+posto\\s+di|contro)\\s*"+MONEY,false],
    [reference+"\\s*[:=]?\\s*"+MONEY+gap+current+"\\s*[:=]?\\s*"+MONEY,true],
    [current+"\\s*[:=]?\\s*"+MONEY+gap+reference+"\\s*[:=]?\\s*"+MONEY,false],
    ["(?:da|prima)\\s*"+MONEY+"\\s*(?:a|ora|adesso|oggi|→|➡️)\\s*"+MONEY,true]
  ];
  let pair=null;
  for(const [p,reverse] of patterns){
    const m=t.match(new RegExp(p,"i"));if(!m||!/€|EUR/i.test(m[0]))continue;
    const price=euro(m[reverse?2:1]),oldPrice=euro(m[reverse?1:2]);
    if(oldPrice>price&&price>0){pair={price,oldPrice};break;}
  }
  if(!pair){
    const crossed=[...html.matchAll(/<(?:s|del|strike)\b[^>]*>([\s\S]*?)<\/(?:s|del|strike)>/gi)].map(m=>plain(m[1]).match(new RegExp(MONEY,"i"))).filter(m=>m&&/€|EUR/i.test(m[0]));
    const other=plain(html.replace(/<(?:s|del|strike)\b[^>]*>[\s\S]*?<\/(?:s|del|strike)>/gi," "));
    const amounts=[...other.matchAll(new RegExp("(?:€\\s*)("+AMOUNT+")|("+AMOUNT+")\\s*(?:€|EUR)","gi"))].map(m=>euro(m[1]||m[2])).filter(Boolean);
    if(crossed.length===1&&new Set(amounts).size===1&&euro(crossed[0][1])>amounts[0])pair={price:amounts[0],oldPrice:euro(crossed[0][1])};
  }
  if(!pair)return null;
  const discount=Math.round((pair.oldPrice-pair.price)*100/pair.oldPrice);
  return discount>=1&&discount<=99?{...pair,discount}:null;
}
function allowedPhoto(raw){
  const u=urlOf(raw.startsWith("//")?"https:"+raw:raw);
  if(!u)return "";
  const h=u.hostname.toLowerCase(),path=u.pathname.toLowerCase();
  const telegram=["telesco.pe","cdn-telegram.org","telegram-cdn.org"].some(d=>h===d||h.endsWith("."+d))&&path.includes("/file/");
  const amazon=["media-amazon.com","images-amazon.com"].some(d=>h===d||h.endsWith("."+d))&&(/\/images\/i\//i.test(path)||/\.(?:jpg|jpeg|png|webp)$/i.test(path));
  return (telegram||amazon)&&!/(?:emoji|avatar|sticker)/i.test(path)?u.href:"";
}
export function exactPostPhoto(chunk){
  // Only media attached to this single-product message; never an avatar, emoji or other post.
  const photo=[],preview=[];
  for(const m of chunk.matchAll(/<(?:a|i|div|img)\b[^>]*>/gi)){
    const tag=m[0],cls=tag.match(/\bclass\s*=\s*["']([^"']+)["']/i)?.[1]||"";
    if(!/\b(?:tgme_widget_message_photo_wrap|link_preview_image|tgme_widget_message_photo)\b/i.test(cls))continue;
    const raw=tag.match(/background-image\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i)?.[1]||tag.match(/\b(?:src|data-src)=["']([^"']+)["']/i)?.[1]||"";
    const image=raw?allowedPhoto(decode(raw.trim())):"";
    if(image)(cls.includes("link_preview_image")?preview:photo).push(image);
  }
  const p=[...new Set(photo)],v=[...new Set(preview)];
  return p.length===1?p[0]:p.length===0&&v.length===1?v[0]:"";
}
export function parsePublicChannel(html,channel,now=Date.now()){
  const chunks=html.split(/<div\b[^>]*class="[^"]*\btgme_widget_message_wrap\b[^"]*"[^>]*>/i).slice(1);
  const items=[];
  for(const chunk of chunks){
    const post=chunk.match(/data-post="[^"]+\/(\d+)"/i)?.[1];
    const message=chunk.match(/<div\b[^>]*class="[^"]*\btgme_widget_message_text\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1];
    const time=Date.parse(chunk.match(/<time\b[^>]*datetime="([^"]+)"/i)?.[1]||"");
    if(!post||!message||!Number.isFinite(time)||time>now+5*60e3||now-time>MAX_AGE_MS)continue;
    const content=plain(message);
    if(/aliexpress|temu|shein|banggood|dhgate|geekbuying|offerta scaduta|esaurit[oa]|terminat[oa]|non più disponibile|annullat[oa]/i.test(content))continue;
    const links=[...message.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map(m=>urlOf(m[1])).filter(u=>u&&(AMAZON_HOSTS.has(u.hostname)||SHORT_HOSTS.has(u.hostname)));
    const inlineLinks=[...chunk.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)].map(m=>urlOf(m[1])).filter(u=>u&&AMAZON_HOSTS.has(u.hostname));
    if(!links.length&&!inlineLinks.length)continue;
    const direct=[...new Set([...links,...inlineLinks].map(u=>asinFrom(u.href)).filter(Boolean))];
    const short=[...new Set(links.filter(u=>SHORT_HOSTS.has(u.hostname)).map(u=>u.href))];
    // Multiple products in one post can mismatch title and destination. Skip ambiguous posts.
    if(direct.length>1||short.length>1||(!direct.length&&short.length!==1))continue;
    const noLinks=message.replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi," ");
    const bolds=[...noLinks.matchAll(/<(?:b|strong)\b[^>]*>([\s\S]*?)<\/(?:b|strong)>/gi)].map(m=>m[1]);
    const lines=plain(noLinks).split("\n");
    const title=[...lines,...bolds].map(safeTitle).find(Boolean);
    if(!title)continue;
    const category=categoryFor(title);
    if(HOUSEHOLD_CHANNELS.has(channel)&&category!==HOUSEHOLD_CATEGORY)continue;
    // Explicitly exclude lists of multiple offers and calls to buy a membership or gift card.
    if(/(?:migliori|top) (?:offerte|prodotti)|offerte del giorno|gift card|buono regalo|abbonamento/i.test(content.slice(0,200)))continue;
    if(/<(?:s|del|strike)\b[^>]*>[^<]*\d[^<]*€[^<]*(?:invece di|anzich)/i.test(message))continue;
    const pair=reportedPricePair(content,message),image=exactPostPhoto(chunk);
    // If the reference amount was not published, keep only an explicitly stated current price; never reconstruct it from a rounded percentage.
    const cash=[...content.matchAll(new RegExp("(?:€\\s*)("+AMOUNT+")|("+AMOUNT+")\\s*(?:€|EUR)","gi"))].map(m=>euro(m[1]||m[2])).filter(Boolean);
    const single=!pair&&new Set(cash).size===1&&!/(?:codice sconto|coupon|risparmia|spedizione|buono|rimborso|fino a)\s*[:=]?\s*(?:€|\d)/i.test(content)?cash[0]:0;
    items.push({title,asin:direct[0]||"",shortLink:direct.length?"":short[0],source:channel,post,observedAt:new Date(time).toISOString(),priority:pair?.discount||0,...(pair|| (single?{price:single}:{})),conditional:/coupon|codice sconto|iscriviti e risparmia|acquisto periodico|checkout|check-out/i.test(content),image,category});
  }
  return items;
}
// Do not visit an Amazon product page or retain other publishers' tags. Resolve only
// allowlisted short URLs and stop as soon as the direct amazon.it ASIN is present.
export async function resolveAmazonAsin(raw,fetcher=fetch){
  let u=urlOf(raw);
  for(let n=0;n<4&&u;n++){
    const direct=asinFrom(u.href);if(direct)return direct;
    if(!SHORT_HOSTS.has(u.hostname))return "";
    try{
      const response=await fetcher(u.href,{method:"HEAD",redirect:"manual",headers:REQUEST_HEADERS,signal:AbortSignal.timeout(2500)});
      const location=response.headers.get("location");
      if(!location||response.status<300||response.status>=400)return "";
      u=urlOf(new URL(location,u).href);
    }catch{return "";}
  }
  return u?asinFrom(u.href):"";
}
async function scanChannel(channel){
  const base="https://t.me/s/"+encodeURIComponent(channel);
  let items=[],ok=false,before;
  for(let page=0;page<3;page++){
    try{
      const response=await fetch(base+(before?"?before="+before:""),{headers:REQUEST_HEADERS,signal:AbortSignal.timeout(5500),redirect:"error"});
      if(!response.ok)break;
      const html=await response.text();
      if(!/tgme_widget_message_wrap/.test(html))break;
      ok=true;items.push(...parsePublicChannel(html,channel));
      const ids=[...html.matchAll(/data-post="[^"]+\/(\d+)"/g)].map(m=>Number(m[1]));
      const oldest=ids.length?Math.min(...ids):0;
      const dates=[...html.matchAll(/<time\b[^>]*datetime="([^"]+)"/g)].map(m=>Date.parse(m[1])).filter(Number.isFinite);
      if(!oldest||before===oldest||!dates.length||Math.min(...dates)<Date.now()-MAX_AGE_MS)break;
      before=oldest;
    }catch{break;}
  }
  return {ok,items};
}
async function mapLimit(arr,limit,fn){
  const result=new Array(arr.length);let next=0;
  await Promise.all(Array.from({length:Math.min(limit,arr.length)},async()=>{while(next<arr.length){const i=next++;result[i]=await fn(arr[i])}}));
  return result;
}
async function scan(tag){
  const results=await Promise.all(CHANNELS.map(scanChannel));
  const channels=results.filter(r=>r.ok).length;
  const quality=o=>Number(Boolean(o.image&&o.price&&o.oldPrice))*2+Number(Boolean(o.price&&o.oldPrice))+Number(Boolean(o.image&&o.price))*.25+Number(Boolean(o.price))*.1;
  const pool=results.flatMap(r=>r.items).sort((a,b)=>quality(b)-quality(a)||b.priority-a.priority||Date.parse(b.observedAt)-Date.parse(a.observedAt));
  // Keep the entire identified ASIN catalog, not just candidates for the homepage.
  // Reserve a bounded number of short-link resolutions, fairly across categories.
  const direct=pool.filter(x=>x.asin);
  const groups=new Map(),seenShort=new Set();
  for(const item of pool){
    if(item.asin||!item.shortLink||seenShort.has(item.shortLink))continue;
    seenShort.add(item.shortLink);
    const list=groups.get(item.category)||[];list.push(item);groups.set(item.category,list);
  }
  const lookups=[...groups.values()];
  const queue=[];
  for(let i=0;queue.length<48&&lookups.some(list=>i<list.length);i++){
    for(const list of lookups){if(list[i])queue.push(list[i]);if(queue.length>=48)break}
  }
  const resolved=await mapLimit(queue,16,async item=>({...item,asin:await resolveAmazonAsin(item.shortLink)}));
  const unique=new Map();
  for(const item of [...direct,...resolved].filter(i=>i.asin).sort((a,b)=>quality(b)-quality(a)||b.priority-a.priority||Date.parse(b.observedAt)-Date.parse(a.observedAt))){
    if(unique.has(item.asin))continue;
    unique.set(item.asin,{id:"telegram:"+item.asin,asin:item.asin,title:item.title,category:item.category,merchant:"Amazon.it",merchantUrl:"https://www.amazon.it/dp/"+item.asin+"?tag="+encodeURIComponent(tag),sourceMode:"telegram-signal",observedAt:item.observedAt,sourceUrl:"https://t.me/"+encodeURIComponent(item.source)+"/"+item.post,sourceChannel:item.source,image:item.image||"",conditional:item.conditional,...(item.price>0?{price:item.price,...(item.oldPrice>item.price?{oldPrice:item.oldPrice,discount:item.priority,referenceLabel:"Prezzo di riferimento segnalato"}:{})}:{})});
  }
  return {signals:[...unique.values()],channels};
}
export function scanTelegramSignals(tag){
  if(cache.at>Date.now()-5*60e3)return Promise.resolve({signals:cache.signals,channels:cache.channels});
  if(pending)return pending;
  pending=scan(tag).then(result=>{
    cache={at:Date.now(),...result};return result;
  }).finally(()=>{pending=undefined});
  return pending;
}
