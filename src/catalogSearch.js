// Catalog search independent of homepage category, ranking, or three-card limit.
export function normalizeSearch(value="") {
  return String(value??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}
const TV_WORDS=new Set(["tv","televisore","televisori","televisione","television","smarttv"]);
const TV_ACCESSORY=/\b(?:support[oi]|staff[ae]|telecomand[oi]|soundbar|antenna|decoder|hdmi|fire tv stick|tv stick|tv box|mobile tv|tavolino tv|custodia|protezione|monitor)\b/;
const TV_DEVICE=/\b(?:tv|televisor[ei]|televisione|television|smarttv|qled|neo qled|neoqled|oled|qned|the frame)\b/;
const GROUPS=[
  ["smartphone","cellulare","cellulari","telefonino","telefonini"],
  ["notebook","laptop","portatile","portatili"],
  ["cuffia","cuffie","auricolare","auricolari"],
  ["frigorifero","frigoriferi","frigo"],
  ["aspirapolvere","aspiratore"],
  ["detersivo","detersivi","detergente","detergenti"],
  ["cane","cani","dog","dogs"],
  ["gatto","gatti","cat","cats"],
  ["crocchetta","crocchette","croccantino","croccantini"],
  ["cialda","cialde"],
  ["capsula","capsule"],
  ["pannolino","pannolini"],
  ["salvietta","salviette"],
  ["cartuccia","cartucce"],
  ["risma","risme"],
  ["dentifricio","dentifrici"],
  ["bicicletta","biciclette","bici"],
];
const STOP=new Set(["il","lo","la","i","gli","le","un","uno","una","di","da","del","della","per","con","e","in","a"]);
function matchesWord(word, words) {
  const aliases=GROUPS.find(group=>group.includes(word))||[word];
  return aliases.some(alias=>words.some(w=>w===alias||(alias.length>=2&&w.startsWith(alias)&&(alias.length>=3||w.length<=alias.length+3))));
}
export function matchesCatalogProduct(product, query) {
  const q=normalizeSearch(query);
  if(!q)return false;
  const title=normalizeSearch([product.title,product.amazonTitle,product.query,product.asin].filter(Boolean).join(" "));
  const metadata=normalizeSearch([product.category,product.merchant].filter(Boolean).join(" "));
  const titleWords=title.split(" "), words=(title+" "+metadata).trim().split(" ");
  const tokens=q.split(" ").filter(word=>!STOP.has(word));
  if(!tokens.length)return title.includes(q);
  const asksTV=tokens.some(word=>TV_WORDS.has(word));
  const asksAccessory=TV_ACCESSORY.test(q);
  if(asksTV&&!asksAccessory&&(!TV_DEVICE.test(title)||TV_ACCESSORY.test(title)))return false;
  return tokens.every(word=>{
    if(TV_WORDS.has(word))return asksAccessory?TV_DEVICE.test(title):true;
    if(asksTV&&["pollici","inch"].includes(word)&&tokens.some(token=>/^\d+$/.test(token)))return true;
    // Numeric model sizes must match a whole token or a combined specification
    // such as "55pollici", never the first digits of 5500.
    if(/^\d+$/.test(word))return titleWords.some(w=>w===word||new RegExp("^"+word+"(?:pollici|inch|gb|tb|hz|w|cm)$").test(w));
    return matchesWord(word,words);
  });
}
function saving(product) {
  if(Number(product.oldPrice)>Number(product.price)&&Number(product.price)>0)
    return Math.round((1-Number(product.price)/Number(product.oldPrice))*100);
  if(product.sourceMode!=="telegram-signal"&&Number(product.price)>0&&Number(product.discount)>0)return Number(product.discount);
  return 0;
}
export function buildSearchCatalog(offers=[],signals=[]) {
  const results=new Map();
  for(const item of [...offers,...signals]){
    if(!item?.title||!item.merchantUrl)continue;
    const asin=String(item.asin||"").toUpperCase();
    const key=asin?"amazon:"+asin:item.id?"offer:"+item.id:"merchant:"+normalizeSearch(item.merchant)+"|"+normalizeSearch(item.title);
    if(!results.has(key))results.set(key,item);
  }
  return [...results.values()];
}
export function searchCatalog(catalog,query) {
  if(!normalizeSearch(query))return [];
  return catalog.filter(item=>matchesCatalogProduct(item,query)).sort((a,b)=>{
    const priced=Number(Number(b.price)>0)-Number(Number(a.price)>0);
    return priced||saving(b)-saving(a)||Number(Boolean(b.image))-Number(Boolean(a.image))||(Date.parse(b.observedAt)||0)-(Date.parse(a.observedAt)||0)||String(a.title).localeCompare(String(b.title),"it");
  });
}
