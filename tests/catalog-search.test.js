import test from "node:test";
import assert from "node:assert/strict";
import {buildSearchCatalog,searchCatalog,matchesCatalogProduct} from "../src/catalogSearch.js";
const product=(asin,title,extra={})=>({id:asin,asin,title,merchantUrl:"https://www.amazon.it/dp/"+asin,sourceMode:"telegram-signal",merchant:"Amazon.it",...extra});
const tvs=[
 product("B000000001",'Samsung Smart TV NeoQLED 55"',{price:300,oldPrice:600}),
 product("B000000002",'Hisense Televisore 65 pollici',{price:200,oldPrice:500}),
 product("B000000003",'LG OLED 48 pollici',{price:400,oldPrice:700}),
 product("B000000004",'Sony Bravia TV 75"',{price:600,oldPrice:900}),
 product("B000000005",'TCL Televisione 43 pollici',{price:180,oldPrice:240}),
];
const accessory=product("B000000006","Staffa supporto TV 55 pollici");
const stick=product("B000000007","Amazon Fire TV Stick 4K");
test("TV finds all five matches, not a three-product home limit, excluding accessories",()=>{
 const catalog=buildSearchCatalog([], [...tvs,accessory,stick]);
 const matches=searchCatalog(catalog,"TV");
 assert.equal(matches.length,5);
 assert.equal(matches[0].asin,"B000000002");
 assert.deepEqual(new Set(searchCatalog(catalog,"televisore").map(x=>x.asin)),new Set(tvs.map(x=>x.asin)));
});
test("brand, screen size and explicit accessories",()=>{
 assert.equal(searchCatalog(tvs,"Samsung TV 55 pollici")[0].asin,"B000000001");
 assert.equal(searchCatalog(tvs,"TV 55").length,1);
 assert.equal(searchCatalog([accessory,...tvs],"supporto TV")[0].asin,accessory.asin);
 assert.equal(matchesCatalogProduct(stick,"TV"),false);
});
test("official offer takes precedence for identical ASIN, other stores remain searchable",()=>{
 const official={...tvs[0],sourceMode:"amazon",price:299};
 const chain={id:"awin:123:1",title:"Samsung Smart TV 55",merchant:"Unieuro",merchantUrl:"https://awin1.com/pclick.php",price:250,oldPrice:500,sourceMode:"awin"};
 const catalog=buildSearchCatalog([official,chain],tvs);
 assert.equal(catalog.length,6);
 assert.equal(catalog.find(x=>x.asin===official.asin).price,299);
 assert.equal(searchCatalog(catalog,"Unieuro TV").length,1);
});
test("unknown queries do not invent catalog items",()=>assert.equal(searchCatalog(tvs,"xyznonesistente").length,0));
