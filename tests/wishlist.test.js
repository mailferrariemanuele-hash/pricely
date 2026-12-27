import test from "node:test";
import assert from "node:assert/strict";
import {buildSearchCatalog} from "../src/catalogSearch.js";
import {wishlistOffer,wishlistInput,productWish,wishlistDiscount,sameWish,legacyProduct} from "../src/wishlist.js";
const signal=(asin,title,price,oldPrice)=>({id:asin,asin,title,price,oldPrice,merchant:"Amazon.it",merchantUrl:"https://www.amazon.it/dp/"+asin+"?tag=affariradar0b-21",sourceMode:"telegram-signal"});
const samsung=signal("B000000001","Samsung Smart TV 65 pollici",420,700);
const lg=signal("B000000002","LG Smart TV 55 pollici",300,900);
const accessory=signal("B000000003","Staffa supporto TV",1,100);
const vacuum=signal("B000000004","Aspirapolvere Bosch",100,200);
const chain={id:"awin:123:456",title:"Sony Smart TV 55 pollici",price:250,oldPrice:1000,merchant:"Unieuro",merchantUrl:"https://awin1.com/pclick.php",sourceMode:"awin"};
const unknown=signal("B000000005","Telefono smartphone",0,100);
const catalog=buildSearchCatalog([chain],[samsung,lg,accessory,vacuum,unknown]);
test("generic TV searches both feeds and selects the strongest discount excluding accessories",()=>{
 assert.equal(wishlistOffer({title:"TV"},catalog),chain);
 assert.equal(wishlistOffer({title:"Samsung TV 65"},catalog),samsung);
 assert.equal(wishlistOffer({title:"TV 55"},catalog),chain);
});
test("saved exact ASIN keeps the correct product and affiliate URL even with a better deal on another model",()=>{
 const wish=productWish(samsung);
 assert.equal(wishlistOffer(wish,catalog).merchantUrl,samsung.merchantUrl);
 assert.equal(wishlistOffer(wish,[lg,chain]),null);
 assert.equal(sameWish(wish,productWish(lg)),false);
});
test("manual input supports Amazon links and ASINs, not arbitrary 10-character substrings",()=>{
 assert.equal(wishlistInput("aspirapolvere",catalog).asin,"");
 assert.equal(wishlistOffer(wishlistInput("aspirapolvere",catalog),catalog),vacuum);
 assert.equal(wishlistInput("https://www.amazon.it/dp/B000000001?tag=affariradar0b-21",catalog).asin,samsung.asin);
 assert.equal(wishlistInput("B000000001",catalog).title,samsung.title);
});
test("Awin exact product remains pinned, legacy IDs resolve, missing offers do not become unrelated",()=>{
 const wish=productWish(chain);
 assert.equal(wishlistOffer(wish,catalog),chain);
 assert.equal(wishlistOffer(wish,[samsung,lg]),null);
 assert.equal(legacyProduct(chain.id,catalog),chain);
});
test("unknown price never triggers an alert or an invented discount",()=>{
 assert.equal(wishlistDiscount(unknown),0);
 assert.equal(wishlistDiscount(samsung),40);
 assert.equal(wishlistOffer({title:"xyz123nonpresente"},catalog),null);
 assert.equal(wishlistOffer({title:"aspirapolvere",asin:"ASPIRAPOLV"},catalog),vacuum);
});
