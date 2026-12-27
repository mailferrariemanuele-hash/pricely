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
];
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
  const t=plain(value).replace(/^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\s!*-]+/u,"").replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D]+$/u,"").replace(/^(?:sabato|domenica|lunedì|martedì|mercoledì|giovedì|venerdì) con\s+/i,"").trim();
  if(t.length<8||t.length>155||/[:：]\s*$/.test(t)||/\b(?:consiglia|consigliato|segnala|presenta|suggerisce|segnalazione)\b$/i.test(t)||/^(?:super\s*(?:deal|prezzo|promo)|top\s*(?:deal|prezzo|promo)|deal del giorno|imperdibile|rovina prezzo|occasionissima|affare|segnalazione|novità|buongiorno|buonasera|vai al|scopri|approfitta|ultimi pezzi|spedizione|prezzo bomba|solo oggi)\b/i.test(t)||/\b(?:con coach personale|clicca qui|aggiungi al carrello|fino a esaurimento|in regalo)\b/i.test(t)||/https?:|www\.|€|\b(?:invece di|acquista ora|prezzo|risparmio|sconto|offerte|telegram|codice sconto|coupon|guadagn|clicca|amazon prime)\b/i.test(t)||/^amazon\s*$/i.test(t))return "";
  if(/\b(?:pistola|munizion|coltello|tabacco|sigarett|svapo|dieta|integrator|dimagrant|farmac|medicinal|test gravidanza|sex toy|adulti|pornograf|cannabis|cbd|alcol|whisky|vodka|birra)\b/i.test(t))return "";
  return t;
}
// Only extract a product identification and its own link, not descriptions, imagery or prices.
// Reported price pairs are used solely as an internal discovery priority (never output).
function priceScore(text){
  const m=text.match(/(\d{1,5}(?:[.,]\d{1,2})?)\s*€\s*(?:invece di|anziché|anziche|prima)\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*€/i);
  if(!m)return 0;const now=Number(m[1].replace(",",".")),before=Number(m[2].replace(",","."));return before>now&&now>0?Math.min(95,Math.round((1-now/before)*100)):0;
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
    if(/aliexpress|temu|shein|banggood|dhgate|geekbuying|offerta scaduta|esaurit[oa]|terminat[oa]/i.test(content))continue;
    const links=[...message.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map(m=>urlOf(m[1])).filter(u=>u&&(AMAZON_HOSTS.has(u.hostname)||SHORT_HOSTS.has(u.hostname)));
    if(!links.length)continue;
    const direct=[...new Set(links.map(u=>asinFrom(u.href)).filter(Boolean))];
    const short=[...new Set(links.filter(u=>SHORT_HOSTS.has(u.hostname)).map(u=>u.href))];
    // Multiple products in one post can mismatch title and destination. Skip ambiguous posts.
    if(direct.length>1||(!direct.length&&short.length!==1))continue;
    const noLinks=message.replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi," ");
    const bolds=[...noLinks.matchAll(/<(?:b|strong)\b[^>]*>([\s\S]*?)<\/(?:b|strong)>/gi)].map(m=>m[1]);
    const lines=plain(noLinks).split("\n");
    const title=[...lines,...bolds].map(safeTitle).find(Boolean);
    if(!title)continue;
    // Explicitly exclude lists of multiple offers and calls to buy a membership or gift card.
    if(/(?:migliori|top) (?:offerte|prodotti)|offerte del giorno|gift card|buono regalo|abbonamento/i.test(content.slice(0,200)))continue;
    items.push({title,asin:direct[0]||"",shortLink:direct.length?"":short[0],source:channel,post,observedAt:new Date(time).toISOString(),priority:priceScore(content),category:categoryFor(title)});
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
  for(let page=0;page<2;page++){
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
  const pool=results.flatMap(r=>r.items).sort((a,b)=>b.priority-a.priority||Date.parse(b.observedAt)-Date.parse(a.observedAt));
  // Distribute short-link lookups across all categories rather than letting tech dominate.
  const groups=new Map();
  for(const item of pool){const list=groups.get(item.category)||[];if(list.length<12)list.push(item);groups.set(item.category,list);}
  const chosen=[...groups.values()].flat();
  const lookups=[...groups.values()].map(list=>list.filter(x=>!x.asin));
  const queue=[];
  for(let i=0;i<12;i++)for(const list of lookups)if(list[i])queue.push(list[i]);
  const resolved=await mapLimit(queue.slice(0,48),16,async item=>({...item,asin:await resolveAmazonAsin(item.shortLink)}));
  const unique=new Map();
  for(const item of [...chosen.filter(x=>x.asin),...resolved].filter(i=>i.asin).sort((a,b)=>b.priority-a.priority||Date.parse(b.observedAt)-Date.parse(a.observedAt))){
    if(unique.has(item.asin))continue;
    unique.set(item.asin,{id:"telegram:"+item.asin,asin:item.asin,title:item.title,category:item.category,merchant:"Amazon.it",merchantUrl:"https://www.amazon.it/dp/"+item.asin+"?tag="+encodeURIComponent(tag),sourceMode:"telegram-signal",observedAt:item.observedAt});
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
