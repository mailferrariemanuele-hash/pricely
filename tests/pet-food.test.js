import test from "node:test";
import assert from "node:assert/strict";
import {PET_FOOD_CATEGORY,isPetFood} from "../lib/petFood.js";
import {parsePublicChannel} from "../lib/telegram.js";
import {normalizeFeed} from "../lib/awin.js";
import {mapItem} from "../api/offers.js";
import {searchCatalog} from "../src/catalogSearch.js";

test("pet food excludes accessories and human food",()=>{
  for (const title of ["Purina One crocchette per gatti adulti","Royal Canin cibo secco cane","Whiskas cibo umido gatti","Snack per cani","Mangime per pappagalli","Fiocchi per pesci tropicali","Pellet per conigli","Dog food adult","Alimento completo per gatti","Biscotti per cani"]) assert.equal(isPetFood(title),true,title);
  for (const title of ["Lettiera per gatti","Distributore automatico cibo per cani","Ciotola crocchette cane","Contenitore per crocchette gatti","Giocattolo per cani","Crocchette di patate","Deter­sivo per casa","Shampoo per cani","Integratore alimentare per gatti"]) assert.equal(isPetFood(title),false,title);
});
test("Amazon classifies pet food and requires real price pair and image",()=>{
  const item={asin:"B000000021",itemInfo:{title:{displayValue:"Crocchette per cani adulti"}},images:{primary:{large:{url:"https://m.media-amazon.com/images/I/example.jpg"}}},offersV2:{listings:[{price:{money:{amount:10},savingBasis:{money:{amount:20}},savings:{percentage:50}}}]}};
  const mapped=mapItem(item,"Altre occasioni");
  assert.equal(mapped.category,PET_FOOD_CATEGORY);
  assert.equal(mapped.discount,50);
  assert.equal(mapItem({...item,itemInfo:{title:{displayValue:"Lettiera per gatti"}}},PET_FOOD_CATEGORY),null);
  assert.equal(mapItem({...item,images:{}},PET_FOOD_CATEGORY),null);
  assert.equal(searchCatalog([mapped],"crocchette cane").length,1);
});
test("existing Telegram signals classify pet food and retain direct offer details",()=>{
  const now=Date.now(),date=new Date(now).toISOString();
  const html='<div class="tgme_widget_message_wrap"><div data-post="fixture/195"><time datetime="'+date+'"></time><a class="tgme_widget_message_photo_wrap" style="background-image:url(https://m.media-amazon.com/images/I/example.jpg)"></a><div class="tgme_widget_message_text">Purina One crocchette per gatti adulti<br>10,00 € invece di 20,00 €<br><a href="https://www.amazon.it/dp/B000000010">Vai</a></div></div></div>';
  const [offer]=parsePublicChannel(html,"fixture",now);
  assert.equal(offer.category,PET_FOOD_CATEGORY);
  assert.equal(offer.asin,"B000000010");assert.equal(offer.priority,50);assert.ok(offer.image);
});
test("Awin classifies food without adding unauthorized merchants",()=>{
  const head=["aw_deep_link","product_name","merchant_id","merchant_name","currency","search_price","product_price_old","aw_product_id","merchant_image_url"];
  const row=(id,title,merchantId,name)=>["https://www.awin1.com/pclick.php?p="+id+"&a=3201924&m="+merchantId,title,merchantId,name,"EUR","10","20",id,"https://www.example.com/image.jpg"];
  const rows=[head,row("1","Crocchette per cani adulti","10139","Unieuro IT"),row("2","Contenitore cibo per gatti","10139","Unieuro IT"),row("3","Cibo per gatti","99999","Negozio locale")];
  const offers=normalizeFeed(rows.map(r=>r.join(",")).join("\n"),undefined,new Set(["10139","99999"]));
  assert.equal(offers.length,2);
  assert.equal(offers.filter(x=>x.category===PET_FOOD_CATEGORY).length,1);
});
