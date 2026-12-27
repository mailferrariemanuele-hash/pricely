import {normalizeSearch,searchCatalog} from "./catalogSearch.js";

export function validWishAsin(value) {
  const asin=String(value||"").trim().toUpperCase();
  return /^[A-Z0-9]{10}$/.test(asin)&&/\d/.test(asin)?asin:"";
}
export function wishlistDiscount(offer) {
  if(!offer||!(Number(offer.price)>0))return 0;
  if(Number(offer.oldPrice)>Number(offer.price))return Math.round((1-Number(offer.price)/Number(offer.oldPrice))*100);
  if(offer.sourceMode!=="telegram-signal"&&Number(offer.discount)>0)return Math.round(Number(offer.discount));
  return 0;
}
export function productWish(product) {
  const asin=validWishAsin(product.asin);
  return {title:String(product.title||product.query||"").trim(),asin,offerId:!asin&&product.id&&product.sourceMode!=="amazon-discovery"?String(product.id):""};
}
export function sameWish(a,b) {
  const aa=validWishAsin(a.asin),ba=validWishAsin(b.asin);
  if(aa||ba)return Boolean(aa&&ba&&aa===ba);
  if(a.offerId||b.offerId)return Boolean(a.offerId&&b.offerId&&String(a.offerId)===String(b.offerId));
  return Boolean(normalizeSearch(a.title)&&normalizeSearch(a.title)===normalizeSearch(b.title));
}
export function wishlistInput(value,catalog) {
  const raw=String(value||"").trim();
  let asin=validWishAsin(raw);
  if(!asin){
    try{
      const url=new URL(raw);
      if(/^(?:www\.)?amazon\.it$/i.test(url.hostname))asin=validWishAsin(url.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/|$)/i)?.[1]);
    }catch{}
  }
  const exact=asin?catalog.find(o=>validWishAsin(o.asin)===asin):catalog.find(o=>normalizeSearch(o.title)===normalizeSearch(raw));
  return exact?productWish(exact):{title:asin||raw,asin,offerId:""};
}
export function wishlistOffer(wish,catalog) {
  const asin=validWishAsin(wish.asin);
  // An exact model never falls back to another product when it leaves the catalog.
  const matches=asin?catalog.filter(o=>validWishAsin(o.asin)===asin):wish.offerId?catalog.filter(o=>String(o.id||"")===String(wish.offerId)):searchCatalog(catalog,wish.title);
  return matches.sort((a,b)=>wishlistDiscount(b)-wishlistDiscount(a)||Number(Number(b.price)>0)-Number(Number(a.price)>0)||(Date.parse(b.observedAt)||0)-(Date.parse(a.observedAt)||0))[0]||null;
}
export function legacyProduct(id,catalog) {
  const asin=validWishAsin(id);
  return catalog.find(o=>String(o.id)===String(id)||(asin&&validWishAsin(o.asin)===asin))||null;
}
