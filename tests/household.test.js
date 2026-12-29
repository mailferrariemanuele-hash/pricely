import test from "node:test";
import assert from "node:assert/strict";
import {HOUSEHOLD_CATEGORY,isHouseholdConsumable} from "../lib/household.js";
import {parsePublicChannel} from "../lib/telegram.js";
import {normalizeFeed} from "../lib/awin.js";
import {mapItem} from "../api/offers.js";
import {searchCatalog} from "../src/catalogSearch.js";

test("recognizes household replenishment products without moving appliances or personal care",()=>{
  for(const name of ["Dash Detersivo Lavatrice in Capsule 50 lavaggi","Finish Powerball Pastiglie Lavastoviglie 100","Lenor Ammorbidente concentrato","Sgrassatore universale","Smacchiatore tessuti","Carta igienica 24 rotoli","Carta da cucina 6 rotoli","Sacchetti per rifiuti 50 l","Detergente per pavimenti","Spugne per piatti","Sale per lavastoviglie","Panni in microfibra","Swiffer Dry Ricariche Microfibra Catturapolvere","Swiffer Wet Lavapavimenti 44 Panni Umidi","Sole Cura Lavatrice Freschezza Floreale"]){
    assert.equal(isHouseholdConsumable(name),true,name);
  }
  for(const name of ["Lavastoviglie Bosch con dosatore detersivo","Lavatrice con dosatore automatico detersivo","Robot aspirapolvere lavapavimenti con detersivo","Porta detersivo da lavabo","Detergente viso idratante","Shampoo per auto","Detergente per mani","Detersivo per automobile auto","Aspirapolvere senza fili","Cuffie Bluetooth","Ricambi per lavastoviglie"]){
    assert.equal(isHouseholdConsumable(name),false,name);
  }
});
test("Telegram assigns consumable ASIN, price pair and exact attached photo",()=>{
  const now=Date.now(),date=new Date(now).toISOString();
  const html='<div class="tgme_widget_message_wrap"><div data-post="fixture/195"><time datetime="'+date+'"></time><a class="tgme_widget_message_photo_wrap" style="background-image:url(https://m.media-amazon.com/images/I/example.jpg)"></a><div class="tgme_widget_message_text">Finish Pastiglie Lavastoviglie 100 pezzi<br>10,00 € invece di 20,00 €<br><a href="https://www.amazon.it/dp/B000000010">Vai</a></div></div></div>';
  const [offer]=parsePublicChannel(html,"fixture",now);
  assert.equal(offer.category,HOUSEHOLD_CATEGORY);
  assert.equal(offer.asin,"B000000010");assert.equal(offer.price,10);assert.equal(offer.oldPrice,20);assert.equal(offer.priority,50);assert.ok(offer.image);
});
test("Awin preserves chain membership, matching affiliate and category separation",()=>{
  const head=["aw_deep_link","product_name","merchant_id","merchant_name","currency","search_price","product_price_old","aw_product_id","merchant_image_url"];
  const row=(id,title,merchantId,name)=>["https://www.awin1.com/pclick.php?p="+id+"&a=3201924&m="+merchantId,title,merchantId,name,"EUR","10","20",id,"https://www.example.com/image.jpg"];
  const rows=[head,row("1","Detersivo lavatrice 50 lavaggi","10139","Unieuro IT"),row("2","Lavatrice Bosch","10139","Unieuro IT"),row("3","Detersivo piatti","99999","Negozio locale")];
  const offers=normalizeFeed(rows.map(r=>r.join(",")).join("\n"),undefined,new Set(["10139","99999"]));
  assert.equal(offers.length,2);
  assert.equal(offers.find(x=>x.title.startsWith("Detersivo")).category,HOUSEHOLD_CATEGORY);
  assert.equal(offers.find(x=>x.title.startsWith("Lavatrice")).category,"Casa e cucina");
});
test("Amazon discovery reclassifies consumables but rejects unrelated results or incomplete price pairs",()=>{
  const item={asin:"B000000011",itemInfo:{title:{displayValue:"Dash detersivo per lavatrice"}},images:{primary:{large:{url:"https://m.media-amazon.com/images/I/example.jpg"}}},offersV2:{listings:[{price:{money:{amount:10},savingBasis:{money:{amount:20}},savings:{percentage:50}}}]}};
  const mapped=mapItem(item,"Casa e cucina");
  assert.equal(mapped.category,HOUSEHOLD_CATEGORY);assert.equal(mapped.discount,50);
  assert.equal(mapItem({...item,itemInfo:{title:{displayValue:"Lavatrice Bosch"}}},HOUSEHOLD_CATEGORY),null);
  assert.equal(mapItem({...item,images:{}},HOUSEHOLD_CATEGORY),null);
  assert.equal(searchCatalog([mapped],"detersivi").length,1);
});

test("dedicated household channels accept a unique Amazon inline-button ASIN and exclude unrelated products",()=>{
 const now=Date.now(),date=new Date(now).toISOString();
 const make=(title,id,asin)=>'<div class="tgme_widget_message_wrap"><div data-post="offertecasaita/'+id+'"><time datetime="'+date+'"></time><a class="tgme_widget_message_photo_wrap" style="background-image:url(https://m.media-amazon.com/images/I/example.jpg)"></a><div class="tgme_widget_message_text">'+title+'<br>10,00 € invece di 20,00 €</div><a class="tgme_widget_message_inline_button" href="https://www.amazon.it/dp/'+asin+'">Vai all’offerta</a></div></div>';
 const html=make("Dash Detersivo Lavatrice 50 lavaggi",1,"B000000101")+make("Televisore Samsung 55 pollici",2,"B000000102");
 const offers=parsePublicChannel(html,"offertecasaita",now);
 assert.equal(offers.length,1);assert.equal(offers[0].asin,"B000000101");assert.equal(offers[0].category,HOUSEHOLD_CATEGORY);
});
