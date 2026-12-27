import test from "node:test";
import assert from "node:assert/strict";
import { normalizeFeed, awinConfigured } from "../lib/awin.js";

const head=["aw_deep_link","product_name","merchant_id","merchant_name","currency","search_price","product_price_old","rrp_price","aw_product_id","merchant_image_url","in_stock","is_for_sale","stock_status","category_name"];
function row(id, name, product, options={}) {
  return [`https://www.awin1.com/pclick.php?p=${options.id||id}&a=${options.publisher||"3201924"}&m=${options.trackingId||id}`,product,id,name,"EUR","50","100","",options.id||id,"https://www.example.com/image.jpg","1","1","in stock",""];
}
const csv=(...rows)=>[head,...rows].map(r=>r.join(",")).join("\n");
const joined=new Set(["10139","18529","16259","29895","37020","16713","114868","116969"]);
test("only approved large chains with matching merchant name and affiliate link",()=>{
 const data=csv(row("10139","Unieuro IT","Smartphone"),row("18529","MediaWorld IT","Televisore"),row("16259","Cisalfa Sport IT","Scarpe running"),row("29895","Toys Center IT","Lego kit"),row("37020","OVS IT","Maglia"),row("16713","Pinalli IT","Crema viso"),row("114868","Marco Cerullo","Sandalo"),row("116969","Guenda","Shampoo"),row("99999","Unieuro IT","TV"),row("10139","Unieuro rivenditore online","TV",{id:"invalid"}),row("10139","Unieuro IT","TV con link errato",{id:"invalid2",publisher:"0000"}));
 const offers=normalizeFeed(data,undefined,joined);
 assert.deepEqual(new Set(offers.map(x=>x.merchant)),new Set(["Unieuro","MediaWorld","Cisalfa Sport","Toys Center","OVS","Pinalli"]));
 assert.equal(offers.length,6);
 assert.equal(offers.find(x=>x.merchant==="Cisalfa Sport").category,"Sport e tempo libero");
 assert.equal(offers.find(x=>x.merchant==="Unieuro").discount,50);
});
test("no membership means no offers, even if a feed includes national chains",()=>{
 assert.equal(normalizeFeed(csv(row("10139","Unieuro IT","Smartphone")),undefined,new Set()).length,0);
});
test("old generic feed URLs cannot activate Awin",()=>{
 const saved={...process.env};
 try{delete process.env.AWIN_CHAIN_FEED_URL;delete process.env.AWIN_CHAIN_EXTRA_FEED_URL;process.env.AWIN_PRODUCT_FEED_URL="https://example.com/old";process.env.AWIN_JOINED_CHAIN_IDS="10139";assert.equal(awinConfigured(),false);}finally{for(const key of ["AWIN_CHAIN_FEED_URL","AWIN_CHAIN_EXTRA_FEED_URL","AWIN_PRODUCT_FEED_URL","AWIN_JOINED_CHAIN_IDS"]){if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key]}}
});
