// Pricely: only official Amazon and Awin sources are allowed.
// Awin: set AWIN_PRODUCT_FEED_URL to the CSV URL generated in MyAwin > Toolbox > Create-a-Feed.
// Amazon: the official Creators API integration is activated only after approved API credentials
// are configured. No third-party deal aggregators, Telegram channels or public preview datasets.
export const config = { maxDuration: 60 };

function decode(value = "") {
  return String(value).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function parseCsv(input) {
  const rows=[]; let row=[], cell="", quoted=false;
  for(let i=0;i<input.length;i++){
    const c=input[i], next=input[i+1];
    if(c==='"'&&quoted&&next==='"'){cell+='"';i++;}
    else if(c==='"') quoted=!quoted;
    else if(c===','&&!quoted){row.push(cell);cell="";}
    else if((c==="\\n"||c==="\\r")&&!quoted){
      if(c==="\\r"&&next==="\\n")i++;
      row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell="";
    } else cell+=c;
  }
  if(cell.length||row.length){row.push(cell);rows.push(row);}
  if(!rows.length)return [];
  const headers=rows.shift().map(v=>v.trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,""));
  return rows.map(values=>Object.fromEntries(headers.map((h,i)=>[h,(values[i]||"").trim()])));
}
function field(row,names){for(const name of names){if(row[name])return row[name];}return "";}
function price(value){
  const n=Number(String(value||"").replace(/[^0-9,.-]/g,"").replace(/\\.(?=\\d{3}(?:\\D|$))/g,"").replace(",","."));
  return Number.isFinite(n)&&n>0?n:null;
}
function category(name,description=""){
  const t=(name+" "+description).toLowerCase();
  if(/smartphone|iphone|televis|\\btv\\b|oled|qled|cuffie|speaker|console|tablet/.test(t))return "Elettronica";
  if(/notebook|laptop|computer|monitor|stampante|ssd|mouse|tastiera|router/.test(t))return "Informatica";
  if(/cucina|friggitrice|aspirapolvere|robot|caff|forno|lavatrice|arredo|casa/.test(t))return "Casa e cucina";
  if(/profumo|crema|shampoo|rasoio|spazzolino|cosmetic|beauty/.test(t))return "Bellezza e cura persona";
  if(/scarpe|giacca|pantalon|maglia|abbigliamento|moda|borsa/.test(t))return "Moda";
  if(/bici|ciclismo|fitness|running|sport|palestra|mtb/.test(t))return "Sport e tempo libero";
  if(/lego|giocattol|puzzle|playmobil|bambol/.test(t))return "Giochi e giocattoli";
  if(/auto|moto|pneumatic|dash.?cam|casco/.test(t))return "Auto e moto";
  return "Altre occasioni";
}
async function getAwinOffers(){
  const url=process.env.AWIN_PRODUCT_FEED_URL;
  if(!url)return [];
  const response=await fetch(url,{headers:{Accept:"text/csv,application/csv,text/plain,*/*"},signal:AbortSignal.timeout(25000)});
  if(!response.ok)throw new Error("Download feed Awin non riuscito: HTTP "+response.status);
  const rows=parseCsv(await response.text());
  return rows.map((r,index)=>{
    const title=decode(field(r,["product_name","productname","name","title"]));
    const current=price(field(r,["search_price","store_price","price","current_price"]));
    const old=price(field(r,["rrp_price","retail_price","original_price","old_price"]));
    const deeplink=field(r,["aw_deep_link","deep_link","deeplink","affiliate_url"]);
    const image=field(r,["merchant_image_url","image_url","image","large_image"]);
    const merchant=decode(field(r,["merchant_name","merchant","advertiser_name"]));
    if(!title||!current||!deeplink||!/^https:\\/\\//i.test(deeplink))return null;
    const discount=old&&old>current?Math.round((1-current/old)*100):0;
    return {id:"awin-"+(field(r,["aw_product_id","product_id","id"])||index),title,price:current,oldPrice:old||current,discount,currency:"EUR",image,merchant,merchantUrl:deeplink,category:category(field(r,["merchant_category","category_name","category"]),title),source:"Awin product feed",sourceMode:"awin",asin:""};
  }).filter(Boolean);
}
export default async function handler(req,res){
  try{
    const awinOffers=await getAwinOffers();
    // Amazon Creators API requires account-specific approved credentials. Until those
    // credentials are configured, do not substitute scraped or third-party data.
    const amazonConfigured=Boolean(process.env.AMAZON_CREATORS_API_ACCESS_KEY&&process.env.AMAZON_CREATORS_API_SECRET&&process.env.AMAZON_PARTNER_TAG);
    const offers=awinOffers;
    res.setHeader("Cache-Control","public, max-age=300, s-maxage=300, stale-while-revalidate=300");
    return res.status(200).json({
      offers,configured:awinOffers.length>0||amazonConfigured,sourceMode:"amazon-awin-only",
      sourceCount:awinOffers.length?1:0,awinConfigured:Boolean(process.env.AWIN_PRODUCT_FEED_URL),
      amazonConfigured,
      message:offers.length?"":(!process.env.AWIN_PRODUCT_FEED_URL&&!amazonConfigured
        ?"Collegamenti richiesti: feed prodotto Awin e credenziali Amazon Creators API. Nessuna fonte alternativa viene utilizzata."
        :!process.env.AWIN_PRODUCT_FEED_URL
          ?"Feed Awin non configurato. Amazon Creators API richiede l'integrazione con le credenziali approvate."
          :"Il feed Awin non contiene offerte valide. Amazon Creators API non è ancora collegata.")
    });
  }catch(error){
    res.setHeader("Cache-Control","no-store");
    return res.status(502).json({offers:[],configured:false,sourceMode:"amazon-awin-only",message:error.message||"Errore nel recupero dei feed ufficiali Amazon/Awin."});
  }
}
