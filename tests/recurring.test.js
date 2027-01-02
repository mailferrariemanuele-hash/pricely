import test from "node:test";
import assert from "node:assert/strict";
import {COFFEE_CATEGORY,BABY_CATEGORY,GROCERY_CATEGORY,OFFICE_CATEGORY,HYGIENE_CATEGORY,recurringCategory} from "../lib/recurring.js";
import {mapItem} from "../api/offers.js";
import {parsePublicChannel} from "../lib/telegram.js";
import {normalizeFeed} from "../lib/awin.js";
import {searchCatalog} from "../src/catalogSearch.js";

const cases=[
  [COFFEE_CATEGORY,["Caffè Borbone 100 cialde","Lavazza caffè in grani 1 kg","100 capsule compatibili Nespresso","Capsule caffè compatibili con macchina Nespresso"]],
  [BABY_CATEGORY,["Pampers pannolini taglia 4","Salviette umidificate per neonati","Omogeneizzato mela e pera"]],
  [GROCERY_CATEGORY,["Pasta Barilla spaghetti 500 g","Biscotti al cioccolato","Tonno in olio di oliva","Riso basmati"]],
  [OFFICE_CATEGORY,["HP 305 cartucce originali","Toner compatibile per stampante laser Brother","Risma di carta A4 500 fogli"]],
  [HYGIENE_CATEGORY,["Dentifricio Colgate Total","Shampoo antiforfora","Deodorante spray ascellare","Testine ricambio spazzolino Oral B","Lamette da barba"]],
];
test("distinguishes all five recurring product categories",()=>{
  for(const [category,titles] of cases)for(const title of titles)assert.equal(recurringCategory(title),category,title);
});
test("does not mistake appliances, accessories, pet care or household cleaners for new recurring categories",()=>{
  for(const title of ["Macchina caffè Nespresso con capsule","Capsule vuote riutilizzabili caffè","Porta capsule Nespresso","Caffettiera moka","Borsa porta pannolini","Baby monitor","Stampante laser con toner incluso","Contenitore toner","Pasta termica CPU","Macchina per pasta","Shampoo per cani","Detersivo per lavatrice","Carta igienica","Deodorante per ambiente","Cibo umido per gatti","Crema viso alla mandorla","Pasta modellabile per bambini","Vino rosso"])assert.equal(recurringCategory(title),"",title);
});
const makeItem=title=>({asin:"B000000021",itemInfo:{title:{displayValue:title}},images:{primary:{large:{url:"https://m.media-amazon.com/images/I/example.jpg"}}},offersV2:{listings:[{price:{money:{amount:10},savingBasis:{money:{amount:20}},savings:{percentage:50}}}]}});
test("Amazon reclassifies all five categories, validating actual price pairs and images",()=>{
  for(const [category,titles] of cases){
    const item=makeItem(titles[0]);
    assert.equal(mapItem(item,"Altre occasioni").category,category);
    assert.equal(mapItem(item,category).discount,50);
    assert.equal(mapItem({...item,images:{}},category),null);
    assert.equal(mapItem(makeItem("Televisore Samsung"),category),null);
  }
  assert.equal(searchCatalog([mapItem(makeItem("Caffè Borbone 100 cialde"))],"cialda").length,1);
});
test("Telegram classifies all five categories and preserves offer details",()=>{
  const now=Date.now(),date=new Date(now).toISOString();
  for(const [category,titles] of cases){
    const html='<div class="tgme_widget_message_wrap"><div data-post="fixture/195"><time datetime="'+date+'"></time><a class="tgme_widget_message_photo_wrap" style="background-image:url(https://m.media-amazon.com/images/I/example.jpg)"></a><div class="tgme_widget_message_text">'+titles[0]+'<br>10,00 € invece di 20,00 €<br><a href="https://www.amazon.it/dp/B000000010">Vai</a></div></div></div>';
    const [offer]=parsePublicChannel(html,"fixture",now);
    assert.equal(offer?.category,category,titles[0]);
    assert.equal(offer.priority,50);assert.ok(offer.image);
  }
});
test("Awin classifies all five categories without allowing new merchants",()=>{
  const head=["aw_deep_link","product_name","merchant_id","merchant_name","currency","search_price","product_price_old","aw_product_id","merchant_image_url"];
  const row=(id,title,merchantId,name)=>["https://www.awin1.com/pclick.php?p="+id+"&a=3201924&m="+merchantId,title,merchantId,name,"EUR","10","20",id,"https://www.example.com/image.jpg"];
  const rows=[head,...cases.map(([,titles],i)=>row(String(i+1),titles[0],"10139","Unieuro IT")),row("6","Caffè macinato","99999","Negozio locale")];
  const offers=normalizeFeed(rows.map(r=>r.join(",")).join("\n"),undefined,new Set(["10139","99999"]));
  assert.equal(offers.length,5);
  for(const [category] of cases)assert.ok(offers.some(x=>x.category===category),category);
});
