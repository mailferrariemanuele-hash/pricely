import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import {Search,Heart,Bell,SlidersHorizontal,Menu,X,ArrowUpRight,Sparkles,Tag,Bike,Dumbbell,Wrench,Laptop,Gamepad2,Check,Plus,Trash2,LoaderCircle,RefreshCw,ShoppingBag,Zap,Smartphone,Home,Shirt,ExternalLink,SprayCan,PawPrint,Coffee,Baby,ShoppingBasket,Printer,Droplets} from "lucide-react";
import {AMAZON_DISCOVERY,amazonDiscoveryLink} from "./amazonDiscovery.js";
import {buildSearchCatalog,searchCatalog} from "./catalogSearch.js";
import {validWishAsin,wishlistDiscount,productWish,sameWish,wishlistInput,wishlistOffer,legacyProduct} from "./wishlist.js";
import {mobileInstallPlatform,shouldInviteInstall,isEmbeddedBrowser,installRoute,androidChromeInstallLink} from "./pwaInstall.js";
import {HOUSEHOLD_CATEGORY} from "../lib/household.js";
import {PET_FOOD_CATEGORY} from "../lib/petFood.js";
import {COFFEE_CATEGORY,BABY_CATEGORY,GROCERY_CATEGORY,OFFICE_CATEGORY,HYGIENE_CATEGORY,RECURRING_CATEGORIES} from "../lib/recurring.js";
import {normalizePreferred,prioritizeCategories,readPreferredCategories,writePreferredCategories} from "./categoryPreferences.js";
import SocialFollow from "./SocialFollow.jsx";
const TAG="affariradar0b-21";
const CATS=[["Tutte",Sparkles],["Elettronica",Smartphone],["Casa e cucina",Home],[HOUSEHOLD_CATEGORY,SprayCan],[PET_FOOD_CATEGORY,PawPrint],[COFFEE_CATEGORY,Coffee],[BABY_CATEGORY,Baby],[GROCERY_CATEGORY,ShoppingBasket],[OFFICE_CATEGORY,Printer],[HYGIENE_CATEGORY,Droplets],["Informatica",Laptop],["Moda",Shirt],["Bellezza e cura persona",Sparkles],["Sport e tempo libero",Dumbbell],["Giochi e giocattoli",Gamepad2],["Auto e moto",Bike],["Altre occasioni",Tag]];
const money=v=>Number(v)>0?new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(Number(v)):"Prezzo n.d.";
const pct=o=>Number(o.discount)>0?Math.round(Number(o.discount)):Number(o.oldPrice)>Number(o.price)?Math.round((1-Number(o.price)/Number(o.oldPrice))*100):0;
const amazon=o=>{const a=String(o.asin||"").toUpperCase();return /^[A-Z0-9]{10}$/.test(a)?"https://www.amazon.it/dp/"+a+"?tag="+TAG:"https://www.amazon.it/s?k="+encodeURIComponent(o.searchTerm||o.title||"offerte")+"&tag="+TAG};
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const categoryAnchor=id=>id==="Tutte"?"elenco-categorie":"categoria-"+norm(id).replace(/ /g,"-");
const standaloneMode=()=>window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
const installPlatform=()=>mobileInstallPlatform(navigator.userAgent,navigator.platform,navigator.maxTouchPoints);
const INSTALL_SEEN="pricely_install_seen_session";
const INSTALLED="pricely_app_installed";
const readFlag=(storage,key)=>{try{return window[storage].getItem(key)==="1"}catch{return false}};
const writeFlag=(storage,key,value=true)=>{try{value?window[storage].setItem(key,"1"):window[storage].removeItem(key)}catch{}};

const makeWishId=()=> "wish-"+(globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2));
async function showBrowserNotification(title,options){
  try{const registration=await navigator.serviceWorker?.getRegistration();if(registration?.active&&registration.showNotification){await registration.showNotification(title,options);return true}}catch{}
  try{const notice=new Notification(title,options);if(options.data?.url)notice.onclick=()=>window.open(options.data.url,"_blank","noopener,noreferrer");return true}catch{return false}
}
function ProductPhoto({o,featured=false}){
  // Use only images belonging to the very same product record. Never search for or substitute an image of another variant.
  const sources=[...new Set([o.image,o.imageFallback].filter(Boolean))];
  const [index,setIndex]=useState(0);
  const image=sources[index];
  return <div className="product-photo">
    {image?<img key={image} src={image} alt={o.title} loading={featured?"eager":"lazy"} decoding="async" referrerPolicy="no-referrer" onLoad={e=>{const el=e.currentTarget;if(/(^|\.)productserve\.com$/i.test(new URL(image,window.location.href).hostname)&&el.naturalWidth<=70&&el.naturalHeight<=70)setIndex(v=>Math.max(v,index+1))}} onError={()=>setIndex(v=>Math.max(v,index+1))}/>:<div className="product-photo-unavailable"><ShoppingBag size={30}/><span>Foto prodotto non disponibile</span></div>}
  </div>
}
function Card({o,saved,toggle,featured=false}){
  const url=o.merchantUrl||(o.merchant==="Amazon.it"?amazon(o):"");
  return <article className={"product-card "+(featured?"featured-card":"")}>
    <ProductPhoto key={o.id+":"+o.image+":"+o.imageFallback} o={o} featured={featured}/>
    <button className={"save-product "+(saved?"saved":"")} onClick={()=>toggle(o)} aria-label={saved?"Rimuovi dalla lista dei desideri":"Aggiungi alla lista dei desideri"} aria-pressed={saved}><Heart size={19} fill={saved?"currentColor":"none"}/></button>
    <div className="product-details">
      <div className="product-tags"><b className="discount-tag">-{pct(o)}%</b><span>{o.merchant||"Negozio"}</span></div>
      <h3 title={o.title}>{o.title}</h3>
      <div className="product-price-block">
        <div className="product-price"><strong>{money(o.price)}</strong>{Number(o.oldPrice)>Number(o.price)&&<del title={o.referenceLabel||"Prezzo di riferimento del negozio"}>{money(o.oldPrice)}</del>}</div>
        {o.referenceLabel&&<small className="product-reference">{o.referenceLabel}</small>}
      </div>
      {url?<a className={featured?"buy-button buy-red":"buy-button"} href={url} target="_blank" rel="sponsored nofollow noreferrer">{o.merchant==="Amazon.it"?"Compra su Amazon":"Vai al negozio"} <ArrowUpRight size={16}/></a>:<span className="buy-button" style={{opacity:.55,cursor:"not-allowed"}} aria-disabled="true">Link non collegato</span>}
    </div>
  </article>
}
function AmazonDiscoveryCard({product,Icon,onSave,saved,featured=false}){
  const {title,query,asin,merchantUrl,observedAt,image,sourceUrl,conditional}=product;
  const signal=Boolean(asin&&observedAt);
  const reported=signal&&Number(product.price)>0&&Number(product.oldPrice)>Number(product.price);
  const stamp=signal?new Date(observedAt).toLocaleString("it-IT",{timeZone:"Europe/Rome",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"";
  return <article className={"product-card amazon-discovery-card"+(featured?" featured-card":"")}>
    {image?<ProductPhoto key={asin+":"+image} o={product} featured={featured}/>:<div className="product-photo discovery-visual" aria-hidden="true"><div className="discovery-icon"><Icon size={34} strokeWidth={1.6}/></div><span>Foto prodotto non rilevata</span></div>}
    <button className={"save-product "+(saved?"saved":"")} aria-label={saved?"Prodotto già nella lista dei desideri":"Aggiungi alla lista dei desideri"} aria-pressed={saved} onClick={()=>onSave(product)}><Heart size={19} fill={saved?"currentColor":"none"}/></button>
    <div className="product-details"><div className="product-tags">{reported&&<b className="discount-tag">-{pct(product)}%</b>}<span>Amazon.it</span><b className="discovery-tag">{signal?"SEGNALATO":"DA VERIFICARE"}</b></div><h3 title={title}>{title}</h3>
      <div className="product-price-block">
        {reported?<div className="product-price"><strong>{money(product.price)}</strong><del title="Prezzo di riferimento riportato nella segnalazione">{money(product.oldPrice)}</del></div>:Number(product.price)>0?<div className="product-price"><strong>{money(product.price)}</strong></div>:<div className="discovery-price">Prezzo non rilevato</div>}
        <small className="product-reference telegram-price-note">{signal?<>{reported?"Prezzi segnalati":Number(product.price)>0?"Prezzo segnalato · riferimento non disponibile":"Segnalazione"} · {stamp}{conditional?" · Verifica coupon/condizioni":""}{sourceUrl&&<> · <a href={sourceUrl} target="_blank" rel="noopener noreferrer">Fonte</a></>}</>:"Sconto e disponibilità da verificare"}</small>
      </div>
      <a className={featured?"buy-button buy-red":"buy-button"} href={merchantUrl||amazonDiscoveryLink(query,TAG)} target="_blank" rel="sponsored nofollow noreferrer">{asin?"Apri su Amazon":"Cerca su Amazon"} <ArrowUpRight size={16}/></a>
    </div>
  </article>
}
function WishRow({w,remove,loading}){
  const o=w.offer,discount=wishlistDiscount(o),reported=o?.sourceMode==="telegram-signal",url=o?.merchantUrl;
  const stamp=reported&&o.observedAt?new Date(o.observedAt).toLocaleString("it-IT",{timeZone:"Europe/Rome",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"";
  return <article className="wish-row">
    <div className="wish-row-heading"><div className="wish-main"><span className="wish-heart"><Heart size={17}/></span><strong>{w.title}</strong></div><button className="wish-remove" aria-label={"Rimuovi "+w.title} onClick={()=>remove(w.id)}><Trash2 size={17}/></button></div>
    {o?<div className="wish-offer">
      <ProductPhoto key={(o.id||o.asin)+":"+o.image} o={o}/>
      <div className="wish-offer-details"><div className="wish-offer-tags">{discount>0&&<b className="discount-tag">-{discount}%</b>}<span>{o.merchant||"Amazon.it"}</span>{reported&&<b className="discovery-tag">SEGNALATO</b>}</div>
      {norm(w.title)!==norm(o.title)&&<strong className="wish-offer-title">{o.title}</strong>}
      <div className="wish-offer-price"><strong>{Number(o.price)>0?money(o.price):"Prezzo da verificare"}</strong>{Number(o.oldPrice)>Number(o.price)&&Number(o.price)>0&&<del>{money(o.oldPrice)}</del>}</div>
      {reported?<small className="wish-offer-note">{Number(o.price)>0?"Prezzo segnalato":"Segnalazione"}{stamp?" · "+stamp:""}{o.conditional?" · Verifica coupon/condizioni":""}{o.sourceUrl&&<> · <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer">Fonte</a></>}</small>:o.referenceLabel&&<small className="wish-offer-note">{o.referenceLabel}</small>}
      {url&&<a className="wish-offer-link" href={url} target="_blank" rel="sponsored nofollow noreferrer">Apri offerta <ExternalLink size={15}/></a>}</div>
    </div>:<p className="wish-unavailable">{loading?"Ricerca dell'offerta in corso…":"Nessuna offerta corrispondente al momento. Il prodotto resta nella lista."}</p>}
  </article>
}
function CategoryPreferences({preferred,onSave}){
  const [draft,setDraft]=useState(preferred);
  const [status,setStatus]=useState(preferred.length?"Preferenze salvate":"");
  const changed=JSON.stringify(draft)!==JSON.stringify(preferred);
  const toggle=id=>{setDraft(previous=>previous.includes(id)?previous.filter(c=>c!==id):[...previous,id]);setStatus("");};
  const save=value=>{
    const persisted=onSave(value);
    setDraft(value);
    setStatus(persisted?(value.length?"Preferenze salvate":"Ordine originale ripristinato"):"Preferenze applicate per questa visita");
  };
  return <section className="hero-preferences" aria-labelledby="category-preferences-title">
    <div className="preferences-heading"><span className="preferences-icon" aria-hidden="true"><SlidersHorizontal size={21}/></span><h2 id="category-preferences-title">Personalizza il tuo Pricely</h2></div>
    <p className="preferences-description">Scegli le categorie che ti interessano: le vedrai per prime a ogni visita.</p>
    <div className="preferences-options" role="group" aria-label="Categorie preferite">
      {CATS.filter(([id])=>id!=="Tutte").map(([id,Icon])=><button type="button" className={"preferences-option"+(draft.includes(id)?" selected":"")} aria-pressed={draft.includes(id)} key={id} onClick={()=>toggle(id)}><Icon size={15} aria-hidden="true"/><span>{id}</span><span className="preferences-check" aria-hidden="true">{draft.includes(id)&&<Check size={12} strokeWidth={3}/>}</span></button>)}
    </div>
    <div className="preferences-actions"><button type="button" className="preferences-save" onClick={()=>save(draft)}><Check size={16} aria-hidden="true"/> Salva preferenze</button>{(draft.length>0||preferred.length>0)&&<button type="button" className="preferences-reset" onClick={()=>save([])}>Ripristina</button>}</div>
    <div className="preferences-status" role="status">{status|| (changed?"Salva per applicare le modifiche":"Nessun account necessario")}</div>
  </section>;
}
export default function App(){
const [offers,setOffers]=useState([]),[amazonSignals,setAmazonSignals]=useState([]),[feed,setFeed]=useState({loading:true,message:"",sourceCount:0,scannedPosts:0}),[preferencesLoaded,setPreferencesLoaded]=useState(false),[category,setCategory]=useState("Tutte"),[query,setQuery]=useState(""),[showSearchSuggestions,setShowSearchSuggestions]=useState(false),[minDiscount,setMinDiscount]=useState("0"),[saved,setSaved]=useState([]),[wishes,setWishes]=useState([]),[wishText,setWishText]=useState(""),[showWishlist,setShowWishlist]=useState(()=>new URLSearchParams(location.search).get("view")==="wishlist"),[mobileMenu,setMobileMenu]=useState(false),[permission,setPermission]=useState("default"),[showNotice,setShowNotice]=useState(false),[installPrompt,setInstallPrompt]=useState(null),[showInstall,setShowInstall]=useState(false),[lastUpdate,setLastUpdate]=useState(null);
const [preferredCategories,setPreferredCategories]=useState(()=>readPreferredCategories(CATS));
const orderedCategories=useMemo(()=>prioritizeCategories(CATS,preferredCategories),[preferredCategories]);
const saveCategoryPreferences=value=>{const valid=normalizePreferred(value,CATS);setPreferredCategories(valid);return writePreferredCategories(valid,CATS);};
const [categoryJump,setCategoryJump]=useState(null),[installHelp,setInstallHelp]=useState(false);
const [searchRequest,setSearchRequest]=useState(()=>{const p=new URLSearchParams(location.search),id=p.get("offer");return id&&id.length<=180?{offerId:id,term:p.get("name")?.slice(0,250)||"Offerta del giorno"}:null;});
const [standalone,setStandalone]=useState(standaloneMode),[online,setOnline]=useState(()=>navigator.onLine);
const notifying=useRef(new Set());
const installSeen=useRef(false);
const selectCategory=id=>{setQuery("");setShowSearchSuggestions(false);setSearchRequest(null);setCategory(id);setCategoryJump({id});};
useLayoutEffect(()=>{
  if(!searchRequest)return;
  const target=document.getElementById("risultati-ricerca");
  if(target){target.focus({preventScroll:true});target.scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});}
},[searchRequest]);
// Scroll only after React has rendered the selected category panel. It may
// not exist yet when switching from one selected category to another.
useLayoutEffect(()=>{
  if(!categoryJump||category!==categoryJump.id)return;
  const target=document.getElementById(categoryAnchor(categoryJump.id));
  if(!target)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.focus({preventScroll:true});
  target.scrollIntoView({behavior:reduced?"instant":"smooth",block:"start"});
  if(!feed.loading)setCategoryJump(null);
},[categoryJump,category,feed.loading]);
const load=async()=>{try{const response=await fetch("/api/offers",{cache:"no-store"});const result=response.ok?await response.json():{offers:[],message:"Feed Amazon non raggiungibile."};const liveOffers=Array.isArray(result.offers)?result.offers:[];setOffers(liveOffers);setAmazonSignals(Array.isArray(result.amazonSignals)?result.amazonSignals:[]);setFeed({loading:false,message:liveOffers.length?(result.message||""):result.message||"Nessuna offerta disponibile.",sourceCount:result.sourceCount||0,telegramChannels:Number(result.telegramChannels)||0,scannedPosts:0});setLastUpdate(new Date())}catch(e){setFeed(v=>({...v,loading:false,message:"Feed temporaneamente non raggiungibile. Riproveremo automaticamente."}))}};
useEffect(()=>{load();const t=setInterval(()=>{if(document.visibilityState==="visible")load()},300000);const vis=()=>{if(document.visibilityState==="visible")load()};document.addEventListener("visibilitychange",vis);window.addEventListener("online",load);return()=>{clearInterval(t);document.removeEventListener("visibilitychange",vis);window.removeEventListener("online",load)}},[]);
useEffect(()=>{try{setSaved(JSON.parse(localStorage.getItem("pricely_saved")||"[]"));setWishes(JSON.parse(localStorage.getItem("pricely_custom_wishes")||"[]"));if("Notification"in window)setPermission(Notification.permission)}catch{}finally{setPreferencesLoaded(true)}
 if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js",{scope:"/"}).catch(()=>{});
 const before=e=>{e.preventDefault();writeFlag("localStorage",INSTALLED,false);setInstallHelp(false);setInstallPrompt(e)};
 const installed=()=>{writeFlag("localStorage",INSTALLED);setInstallPrompt(null);setShowInstall(false);setStandalone(standaloneMode())};
 const mode=window.matchMedia("(display-mode: standalone)"),changed=()=>{const active=standaloneMode();setStandalone(active);if(active)setShowInstall(false)};
 const connection=()=>setOnline(navigator.onLine);
 window.addEventListener("beforeinstallprompt",before);window.addEventListener("appinstalled",installed);
 mode.addEventListener?.("change",changed);window.addEventListener("online",connection);window.addEventListener("offline",connection);
 return()=>{window.removeEventListener("beforeinstallprompt",before);window.removeEventListener("appinstalled",installed);mode.removeEventListener?.("change",changed);window.removeEventListener("online",connection);window.removeEventListener("offline",connection)}
},[]);
useEffect(()=>{if(preferencesLoaded)localStorage.setItem("pricely_saved",JSON.stringify(saved))},[saved,preferencesLoaded]);useEffect(()=>{if(preferencesLoaded)localStorage.setItem("pricely_custom_wishes",JSON.stringify(wishes))},[wishes,preferencesLoaded]);
const items=useMemo(()=>offers.map(o=>({...o,id:o.id||o.asin||o.sourceUrl||o.title,discount:pct(o),category:o.category||"Altre occasioni"})).filter(o=>o.title&&Number(o.price)>0),[offers]);
const filtered=useMemo(()=>items.filter(o=>(category==="Tutte"||o.category===category)&&pct(o)>=Number(minDiscount)).sort((a,b)=>pct(b)-pct(a)),[items,category,minDiscount]);
const top=useMemo(()=>{const officialAsins=new Set(items.map(o=>o.asin).filter(Boolean));return [...items,...amazonSignals.filter(o=>o.asin&&o.image&&Number(o.price)>0&&Number(o.oldPrice)>Number(o.price)&&!officialAsins.has(o.asin))].sort((a,b)=>pct(b)-pct(a)).slice(0,3)},[items,amazonSignals]);
const sections=orderedCategories.filter(([c])=>c!=="Tutte"&&(category==="Tutte"||category===c)).map(([id,Icon])=>{
  const offers=filtered.filter(o=>o.category===id).slice(0,3);
  const knownTitles=new Set(offers.map(o=>norm(o.title)));
  const knownAsins=new Set(items.map(o=>o.asin).filter(Boolean));
  const quality=o=>Number(Boolean(o.image&&Number(o.price)>0&&Number(o.oldPrice)>Number(o.price)))*2+Number(Number(o.price)>0&&Number(o.oldPrice)>Number(o.price))+Number(Boolean(o.image&&Number(o.price)>0))*.25+Number(Number(o.price)>0)*.1;
  const signals=amazonSignals.filter(o=>o.category===id&&!knownAsins.has(o.asin)&&o.title&&o.merchantUrl&&(![HOUSEHOLD_CATEGORY,PET_FOOD_CATEGORY,...RECURRING_CATEGORIES].includes(id)||(o.image&&Number(o.price)>0&&Number(o.oldPrice)>Number(o.price)))&&(Number(minDiscount)===0||(Number(o.price)>0&&Number(o.oldPrice)>Number(o.price)&&pct(o)>=Number(minDiscount)))).sort((a,b)=>quality(b)-quality(a)||pct(b)-pct(a)||Date.parse(b.observedAt)-Date.parse(a.observedAt));
  const editorial=(AMAZON_DISCOVERY[id]||[]).map(([title,query,asin])=>({title,query,asin,merchantUrl:asin?"https://www.amazon.it/dp/"+asin+"?tag="+encodeURIComponent(TAG):undefined}));
  const seen=new Set();
  const discovery=!feed.loading?[...signals,...(Number(minDiscount)===0?editorial:[])].filter(o=>{
    const key=o.asin||norm(o.title);
    if(knownTitles.has(norm(o.title))||(o.asin&&knownAsins.has(o.asin))||seen.has(key))return false;
    seen.add(key);return true;
  }).slice(0,3-offers.length):[];
  return {id,Icon,offers,discovery};
});
const discoveryCount=sections.reduce((n,s)=>n+s.discovery.length,0);

const searchIndex=useMemo(()=>buildSearchCatalog(items,amazonSignals),[items,amazonSignals]);
const isProductSaved=product=>saved.includes(product.id)||wishes.some(w=>sameWish(w,productWish(product)));
const toggleProduct=product=>{
  const entry=productWish(product),wasLegacy=saved.includes(product.id);
  if(wasLegacy)setSaved(v=>v.filter(id=>id!==product.id));
  setWishes(v=>v.some(w=>sameWish(w,entry))?v.filter(w=>!sameWish(w,entry)):wasLegacy?v:[...v,{...entry,id:makeWishId()}]);
};
useEffect(()=>{
  if(!preferencesLoaded||!saved.length||!searchIndex.length)return;
  const found=saved.map(id=>({id,product:legacyProduct(id,searchIndex)})).filter(x=>x.product);
  if(!found.length)return;
  setWishes(v=>{const next=[...v];for(const x of found){const entry=productWish(x.product);if(!next.some(w=>sameWish(w,entry)))next.push({...entry,id:"legacy-"+x.id});}return next});
  setSaved(v=>v.filter(id=>!found.some(x=>x.id===id)));
},[preferencesLoaded,saved,searchIndex]);
const matchingSuggestions=useMemo(()=>searchCatalog(searchIndex,query),[searchIndex,query]);
const searchSuggestions=matchingSuggestions.slice(0,6);
const searchResults=useMemo(()=>searchRequest?.offerId?searchIndex.filter(o=>String(o.id)===searchRequest.offerId||String(o.asin||"")===searchRequest.offerId):searchCatalog(searchIndex,searchRequest?.term||""),[searchIndex,searchRequest]);
const runSearch=(value=query)=>{
  const term=String(value||"").trim();
  if(!term){selectCategory("Tutte");return}
  setQuery(term);setShowSearchSuggestions(false);setCategoryJump(null);setCategory("Tutte");setMinDiscount("0");setSearchRequest({term});
};
const clearSearch=()=>{setQuery("");setSearchRequest(null);setShowSearchSuggestions(false);};
const wishlist=useMemo(()=>{
  const entries=[...wishes];
  for(const id of saved){const product=legacyProduct(id,searchIndex);const entry=product?productWish(product):{title:validWishAsin(id)||"Prodotto salvato ("+id+")",asin:validWishAsin(id),offerId:String(id)};if(!entries.some(w=>sameWish(w,entry)))entries.push({...entry,id:"saved:"+id});}
  return entries.map(w=>({...w,offer:wishlistOffer(w,searchIndex)}));
},[saved,wishes,searchIndex]);
const alertCount=wishlist.filter(w=>wishlistDiscount(w.offer)>0).length;
useEffect(()=>{
  if(!preferencesLoaded||!("Notification"in window)||Notification.permission!=="granted"||feed.loading)return;
  let seen={};try{seen=JSON.parse(localStorage.getItem("pricely_notified")||"{}")}catch{}
  for(const w of wishlist){
    const o=w.offer,discount=wishlistDiscount(o);
    if(!discount)continue;
    const k=w.id+":"+(o.asin||o.id)+":"+discount+":"+Number(o.price);
    if(seen[k]||notifying.current.has(k))continue;
    notifying.current.add(k);
    showBrowserNotification("Offerta trovata su Pricely!",{body:o.title+" · "+money(o.price)+" · -"+discount+"%"+(o.sourceMode==="telegram-signal"?" (prezzo segnalato)":""),
      icon:"/pricely-icon.svg",tag:k,data:{url:o.merchantUrl}}).then(ok=>{if(ok){try{const current=JSON.parse(localStorage.getItem("pricely_notified")||"{}");current[k]=true;localStorage.setItem("pricely_notified",JSON.stringify(current))}catch{}}notifying.current.delete(k)});
  }
},[wishlist,feed.loading,preferencesLoaded,permission]);

const remove=id=>String(id).startsWith("saved:")?setSaved(v=>v.filter(x=>x!==String(id).slice(6))):setWishes(v=>v.filter(x=>x.id!==id));
const addWish=e=>{e.preventDefault();const raw=wishText.trim();if(!raw)return;const entry=wishlistInput(raw,searchIndex);setWishes(v=>v.some(w=>sameWish(w,entry))?v:[...v,{...entry,id:makeWishId()}]);setWishText("")};
const enableAlerts=async()=>{if(!("Notification"in window)){setShowNotice(true);return}try{const p=await Notification.requestPermission();setPermission(p);setShowNotice(true);if(p==="granted")showBrowserNotification("pricely. è pronto!",{body:"Ti avviseremo quando troveremo offerte per la tua lista, mentre il sito è aperto.",icon:"/pricely-icon.svg"})}catch{setShowNotice(true)}};
const markInstallSeen=()=>{installSeen.current=true;writeFlag("sessionStorage",INSTALL_SEEN)};
const closeInstall=()=>{setShowInstall(false);setInstallHelp(false)};
const platform=installPlatform(),embedded=isEmbeddedBrowser(navigator.userAgent);
const installMode=installRoute({platform,ua:navigator.userAgent,hasPrompt:!!installPrompt});
// Reopen the installation invitation when arriving from an explicit Chrome
// link, even when the automatic invitation was previously dismissed.
useEffect(()=>{
  const url=new URL(location.href);
  if(url.searchParams.get("install")!=="1")return;
  url.searchParams.delete("install");
  window.history.replaceState(window.history.state,"",url.href);
  if(!standaloneMode()&&!readFlag("localStorage",INSTALLED)){
    markInstallSeen();setShowInstall(true);
  }
},[]);
useEffect(()=>{
  const eligible=()=>shouldInviteInstall({platform:installPlatform(),standalone:standaloneMode(),installed:readFlag("localStorage",INSTALLED),seen:installSeen.current||readFlag("sessionStorage",INSTALL_SEEN),busy:showWishlist||showInstall||showNotice,online:navigator.onLine});
  if(!eligible())return;
  const timer=window.setTimeout(()=>{if(eligible()){markInstallSeen();setShowInstall(true)}},850);
  return()=>window.clearTimeout(timer);
},[standalone,online,showWishlist,showInstall,showNotice,installPrompt]);
const install=async()=>{
  if(standaloneMode())return;
  markInstallSeen();
  if(installPrompt){
    const prompt=installPrompt;
    closeInstall();setInstallPrompt(null);
    try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==="accepted")writeFlag("localStorage",INSTALLED)}
    catch{setShowInstall(true);setInstallHelp(true)}
  }else{setInstallHelp(showInstall);setShowInstall(true)}
};
const appOffers=()=>{clearSearch();setCategory("Tutte");setCategoryJump(null);document.getElementById("offerte")?.scrollIntoView({block:"start",behavior:"smooth"})};
return <div className={"site-shell"+(standalone?" is-installed":"")}>
<header className="topbar"><div className="topbar-inner"><a className="brand" href="/"><span className="brand-icon"><Tag size={19}/></span><span>pricely<span className="brand-dot">.</span></span></a><nav className={"main-nav "+(mobileMenu?"nav-open":"")}><a href="#offerte" onClick={()=>{clearSearch();setCategory("Tutte");setMobileMenu(false)}}>Offerte</a><a href="#categorie" onClick={()=>setMobileMenu(false)}>Categorie</a><button onClick={()=>{setShowWishlist(true);setMobileMenu(false)}}><Heart size={17}/> Lista dei desideri <b>{wishlist.length}</b>{alertCount>0&&<i>{alertCount}</i>}</button></nav><div className="header-actions">{!standalone&&<button className="install-button" onClick={install}><Plus size={16}/> <span>Scarica l’app</span></button>}<button className="header-icon alerts-button" onClick={enableAlerts} title="Attiva avvisi" aria-label="Avvisi sconti"><Bell size={16}/> <span>Avvisi sconti</span></button><button className="mobile-toggle" aria-label="Menu" aria-expanded={mobileMenu} onClick={()=>setMobileMenu(v=>!v)}>{mobileMenu?<X/>:<Menu/>}</button></div></div></header>
{!online&&<div className="offline-notice" role="status">Connessione assente. I desideri salvati sono disponibili; le offerte non vengono aggiornate.</div>}
<main><section className="hero"><div className="hero-inner"><div className="hero-copy"><p className="hero-kicker"><Sparkles size={14}/> IL RADAR DELLE OCCASIONI</p><h1>Quando il prezzo crolla, <span>Pricely lo trova.</span></h1><p className="hero-description"><span>Scopri le offerte Amazon di oggi e gli sconti dei negozi partner, categoria per categoria.</span><span>Non perderti la <b>Bomba della giornata</b>: le tre migliori offerte del momento.</span><span className="hero-wishlist-highlight"><Bell size={17} aria-hidden="true"/><strong>Salva i prodotti che desideri e attiva gli avvisi per non perdere le migliori offerte.</strong></span></p><div className="search-wrap hero-search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setShowSearchSuggestions(false)}}><div className="search-box"><Search size={18}/><input id="hero-search-input" aria-label="Cerca un prodotto" value={query} onFocus={()=>setShowSearchSuggestions(true)} onChange={e=>{setQuery(e.target.value);setShowSearchSuggestions(true)}} onKeyDown={e=>{if(e.key==="Enter")runSearch();if(e.key==="Escape")setShowSearchSuggestions(false)}} placeholder="Es. TV, cuffie, smartphone..."/>{query&&<button className="clear-search" aria-label="Svuota ricerca" onClick={clearSearch}><X size={15}/></button>}<button className="hero-search-button" onClick={()=>runSearch()}>Trova offerte</button></div>{showSearchSuggestions&&query.trim()&&<div className="search-suggestions">
  {feed.loading&&!searchSuggestions.length?<div className="search-suggestion-status"><LoaderCircle className="spin" size={14}/> Caricamento catalogo…</div>:searchSuggestions.map(o=><button key={o.id||o.asin} onMouseDown={e=>e.preventDefault()} onClick={()=>runSearch(o.title)}><span>{o.title}</span><b>{pct(o)>0?"-"+pct(o)+"%":Number(o.price)>0?money(o.price):"Segnalato"}</b></button>)}
  <button className="search-view-all" onMouseDown={e=>e.preventDefault()} onClick={()=>runSearch()}><span>{matchingSuggestions.length===1?"Mostra il risultato":matchingSuggestions.length?"Mostra tutti i "+matchingSuggestions.length+" risultati":"Cerca nel catalogo: "+query}</span><Search size={16}/></button>
</div>}</div><div className="hero-benefits"><span><Check size={12}/> Nicchie selezionate</span><span><Check size={12}/> Lista dei desideri</span><span><Check size={12}/> Avvisi sui ribassi</span></div><SocialFollow/></div><CategoryPreferences preferred={preferredCategories} onSave={saveCategoryPreferences}/></div></section><div className="page-content">
<section className="explore" id="categorie"><div className="section-heading"><div><p className="section-kicker">ESPLORA</p><h2>La tua passione, al prezzo giusto.</h2></div></div><div className="category-pills">{orderedCategories.map(([id,Icon])=><button key={id} className={!searchRequest&&category===id?"category-pill active":"category-pill"} aria-pressed={!searchRequest&&category===id} aria-controls={searchRequest?"risultati-ricerca":"category-results"} onClick={()=>selectCategory(id)}><span className="category-icon"><Icon size={15} strokeWidth={1.9}/></span><span>{id}</span></button>)}</div></section>
<section className="selection-section" id="offerte">{searchRequest?<section id="risultati-ricerca" className="search-results" tabIndex={-1} aria-labelledby="search-results-title">
<div className="search-results-header">
  <div className="search-results-heading"><span className="search-results-icon" aria-hidden="true"><Search size={23} strokeWidth={2}/></span><div className="search-results-title-block"><h2 id="search-results-title">{searchRequest.offerId?"Offerta del giorno":"Risultati della ricerca"}</h2><p className="search-results-query">“{searchRequest.term}”</p></div></div>
  <button className="search-results-back" onClick={()=>selectCategory("Tutte")}><X size={16}/> Torna alle categorie</button>
</div>
<div className="search-results-body">
  <p className="search-results-count" aria-live="polite">{feed.loading?"Ricerca nel catalogo Amazon e Awin…":<><strong>{searchResults.length} {searchResults.length===1?"prodotto trovato":"prodotti trovati"}</strong><span> su {searchIndex.length} articoli nel catalogo</span></>}</p>
{feed.loading?<div className="loading-state"><LoaderCircle className="spin"/> Sto caricando tutte le offerte...</div>:searchResults.length?<div className={"product-grid search-results-grid"+(searchResults.length===1?" search-results-single":searchResults.length===2?" search-results-pair":"")}>{searchResults.map(o=>o.sourceMode==="telegram-signal"?<AmazonDiscoveryCard key={o.id||o.asin} product={o} Icon={CATS.find(([c])=>c===o.category)?.[1]||Tag} onSave={toggleProduct} saved={isProductSaved(o)}/>:<Card key={o.id} o={o} saved={isProductSaved(o)} toggle={toggleProduct}/>)}</div>:<div className="empty-state"><Search size={27}/><strong>{searchRequest.offerId?"Questa offerta non è più disponibile nel catalogo.":"Nessun prodotto corrispondente nel catalogo."}</strong><span>{searchRequest.offerId?"Prezzi e disponibilità possono cambiare. Consulta le altre offerte aggiornate.":"Prova una marca, un modello o un termine più generico."}</span>{!searchRequest.offerId&&<a className="search-external" href={amazonDiscoveryLink(searchRequest.term,TAG)} target="_blank" rel="sponsored nofollow noreferrer">Cerca su Amazon <ArrowUpRight size={15}/></a>}</div>}
</div></section>:<><div className="selection-heading"><div><p className="section-kicker">SELEZIONE PRICELY.</p><h2>Le occasioni migliori, categoria per categoria</h2><p>Tre prodotti per categoria. Prima gli sconti verificati, poi le segnalazioni Amazon.</p></div><button className="refresh-button" onClick={load} disabled={feed.loading}><RefreshCw size={16} className={feed.loading?"spin":""}/> Aggiorna</button></div>
<section className="bomb-section"><div className="bomb-title"><div><span className="bomb-kicker"><Zap size={15}/> BOMBA DELLA GIORNATA</span><h2>I 3 sconti più forti del momento</h2><p>Gli sconti più alti tra tutte le categorie, con prezzi ufficiali o segnalati alla data indicata.</p></div><span className="bomb-badge"><Zap size={14}/> TOP 3</span></div>{feed.loading?<div className="loading-state"><LoaderCircle className="spin"/> Sto cercando le offerte migliori...</div>:top.length?<div className="product-grid featured-grid">{top.map(o=>o.sourceMode==="telegram-signal"?<AmazonDiscoveryCard key={o.id} product={o} Icon={Tag} onSave={toggleProduct} saved={isProductSaved(o)} featured/>:<Card key={o.id} o={o} saved={isProductSaved(o)} toggle={toggleProduct} featured/>)}</div>:<div className="empty-state"><ShoppingBag size={25}/><strong>Nessuna offerta valida al momento</strong><span>{feed.message||"Il radar aggiornerà automaticamente le occasioni."}</span></div>}</section>
<div className="all-offers-heading" id="elenco-categorie" tabIndex={-1}><div><h2>Le migliori offerte per categoria</h2></div><span>{filtered.length} offerte verificate{discoveryCount?` · ${discoveryCount} segnalazioni Amazon`:""}</span></div><div className="filter-bar"><label className="discount-filter"><SlidersHorizontal size={16}/> Sconto minimo <select value={minDiscount} onChange={e=>setMinDiscount(e.target.value)}><option value="0">Qualsiasi</option><option value="10">10%+</option><option value="20">20%+</option><option value="30">30%+</option><option value="40">40%+</option><option value="50">50%+</option></select></label></div>
{!filtered.length&&!discoveryCount&&!feed.loading&&Number(minDiscount)>0&&<div className="category-filter-empty"><Search size={17}/><span>Nessuna offerta corrisponde ai filtri attuali.</span><button onClick={()=>{setQuery("");setCategory("Tutte");setMinDiscount("0")}}>Azzera filtri</button></div>}
<div className="category-sections" id="category-results" aria-busy={feed.loading}>
{sections.map(s=><section className={"category-section category-panel"+(!s.offers.length&&!s.discovery.length?" category-panel-empty":"")} key={s.id} id={categoryAnchor(s.id)} tabIndex={-1} aria-label={s.id}>
<div className="category-section-heading"><div><span><s.Icon size={18}/></span><h3>{s.id}</h3></div><small>{feed.loading&&!items.length?"Caricamento…":s.discovery.length?(s.offers.length?`${s.offers.length} offerte · ${s.discovery.length} da consultare`:`${s.discovery.length} prodotti Amazon`):s.offers.length+" di 3 offerte"}</small></div>
<div className="product-grid category-panel-grid">
{s.offers.map(o=><Card key={o.id} o={o} saved={isProductSaved(o)} toggle={toggleProduct}/>)}
{s.discovery.map(product=><AmazonDiscoveryCard key={product.asin||product.query} product={product} Icon={s.Icon} onSave={toggleProduct} saved={isProductSaved(product)}/>)}
{Array.from({length:3-s.offers.length-s.discovery.length},(_,i)=><div className="category-slot-empty" key={"empty-"+i} aria-label={feed.loading?"Ricerca offerte in corso":"Nessuna offerta verificata in questa posizione"}><span className="category-slot-icon">{feed.loading?<LoaderCircle size={23} className="spin"/>:<ShoppingBag size={23}/>}</span><strong>{feed.loading?"Ricerca in corso":"Offerta non disponibile"}</strong><small>{feed.loading?"Sto aggiornando il catalogo":Number(minDiscount)>0?"Nessun prodotto con questi filtri":"In attesa di nuove offerte verificate"}</small></div>)}
</div></section>)}
</div></>}
</section>
<section className="wishlist-promo"><div className="promo-icon"><Heart size={24}/></div><div><p className="section-kicker">NON PERDERE IL PROSSIMO RIBASSO</p><h2>Hai un prodotto in mente?</h2><p>Aggiungilo alla lista dei desideri: con il monitoraggio prezzi, Pricely cerca nel catalogo lo sconto più alto disponibile. Attiva gli avvisi di ribasso mentre il sito è aperto.</p></div><button onClick={()=>setShowWishlist(true)}>Apri la lista dei desideri <ArrowUpRight size={17}/></button></section>
<div className="feed-disclaimer"><span><Check size={15}/> Offerte ufficiali Amazon e Awin{feed.telegramChannels?` · ${feed.telegramChannels} canali Telegram`:" · segnalazioni Amazon"}</span><span><RefreshCw size={15}/> Aggiornamento automatico ogni 5 minuti</span><p>Cerchi offerte lampo, super sconti Amazon del 70%, 80% o 90% oppure possibili errori di prezzo? Esplora le occasioni di elettronica, casa, informatica e altre categorie per risparmiare online. Gli sconti eccezionali vengono mostrati quando rilevati; prezzi e disponibilità vanno sempre verificati.</p><p>Gli sconti verificati provengono da Amazon Creators API e dai feed ufficiali Awin. Le schede segnalate mostrano, quando disponibili, le foto e i prezzi riportati dalle fonti Telegram alla data indicata, non confermati in tempo reale da Amazon. Lo sconto è calcolato rispetto al prezzo di riferimento segnalato. Verifica prezzo, disponibilità ed eventuali coupon su Amazon prima di acquistare. I link sono affiliati: potremmo ricevere una commissione senza costi aggiuntivi per te. In qualità di Affiliato Amazon ricevo un guadagno dagli acquisti idonei. Prezzi e disponibilità possono cambiare; verifica sempre sul sito del venditore.</p></div>
<footer className="footer"><a className="brand" href="/"><span className="brand-icon"><Tag size={17}/></span><span>pricely<span className="brand-dot">.</span></span></a><span>Quando il prezzo crolla, Pricely lo trova.</span><small>{lastUpdate?"Ultimo aggiornamento: "+lastUpdate.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}):"Il radar è in ascolto."}</small></footer></div></main>
{showWishlist&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowWishlist(false)}}><section className="wishlist-modal" role="dialog" aria-modal="true"><div className="modal-heading"><div><p className="section-kicker">IL TUO RADAR PERSONALE</p><h2>Lista dei desideri</h2></div><button onClick={()=>setShowWishlist(false)}><X/></button></div><p className="modal-description">Nessuna soglia da impostare: Pricely cerca in tutto il catalogo Amazon e Awin la migliore offerta per ogni prodotto che segui.</p><form className="add-wish-form" onSubmit={addWish}><label>Aggiungi un articolo</label><div><input value={wishText} onChange={e=>setWishText(e.target.value)} placeholder="Nome prodotto, ASIN o link Amazon"/><button disabled={!wishText.trim()}><Plus size={17}/> Aggiungi</button></div><small>Scrivi un nome per cercare tutte le offerte corrispondenti, oppure un ASIN o link Amazon per seguire un prodotto preciso.</small></form><div className="wishlist-list-heading"><strong>I tuoi prodotti <span>{wishlist.length}</span></strong><button onClick={enableAlerts}><Bell size={15}/> {permission==="granted"?"Avvisi attivi":"Attiva avvisi"}</button></div>{wishlist.length?<div className="wishlist-list">{wishlist.map(w=><WishRow key={w.id} w={w} remove={remove} loading={feed.loading}/>)}</div>:<div className="empty-wishlist"><Heart size={28}/><strong>La tua lista è ancora vuota</strong><span>Aggiungi un prodotto o usa il cuore sulle schede delle offerte.</span></div>}<div className="modal-footer"><span>{permission==="granted"?"Notifiche autorizzate · avvisi con Pricely aperto.":"Gli avvisi richiedono il permesso del dispositivo e Pricely aperto."}</span><button onClick={()=>setShowWishlist(false)}>Fatto</button></div></section></div>}
{showNotice&&<div className="toast-panel"><button onClick={()=>setShowNotice(false)}><X size={16}/></button><strong>{permission==="granted"?"Avvisi attivati":permission==="denied"?"Permesso notifiche negato":"Notifiche non disponibili"}</strong><span>{permission==="granted"?"Pricely ti avviserà quando trova offerte per i prodotti della tua lista, mentre il sito è aperto.":"Puoi modificare il permesso notifiche dalle impostazioni del browser."}</span></div>}
{showInstall&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)closeInstall()}}><section className="install-modal pwa-install-modal" role="dialog" aria-modal="true" aria-labelledby="install-title">
  <button aria-label="Chiudi finestra" onClick={closeInstall}><X/></button>
  <div className="pwa-install-heading"><img src="/icon-192.png" width="72" height="72" alt=""/><div><h2 id="install-title">Installa Pricely</h2><p>Porta le migliori offerte sulla schermata Home del tuo telefono.</p></div></div>
  {installMode!=="native"&&<div className="pwa-install-platforms">
    {platform==="android"&&<div className="pwa-install-platform"><span className="pwa-platform-icon"><Smartphone size={22}/></span><div><strong>Android</strong><p>{installMode==="chrome"?<>Tocca <b>Installa l’app</b> per aprire Pricely in Chrome. Se non si apre, scegli <b>Apri nel browser</b> dal menu ⋯.</>:<>Tocca il menu ⋮ di Chrome e scegli <b>Installa app</b> o <b>Aggiungi a schermata Home</b>.</>}</p></div></div>}
    {platform==="ios"&&<div className="pwa-install-platform"><span className="pwa-platform-icon"><Smartphone size={22}/></span><div><strong>iPhone e iPad</strong><p>{embedded?<>Dal menu ⋯ apri la pagina in Safari. </>:null}In Safari tocca <b>Condividi</b> e scegli <b>Aggiungi alla schermata Home</b>.</p></div></div>}
    {platform==="desktop"&&<div className="pwa-install-platform"><span className="pwa-platform-icon"><Laptop size={22}/></span><div><strong>Computer</strong><p>Usa l'icona di installazione nella barra degli indirizzi oppure il menu del browser.</p></div></div>}
  </div>}
  <p className="pwa-install-note"><Check size={16}/> Gratuita, sempre collegata a Pricely e senza passare dagli store.</p>
  {installHelp&&installMode!=="native"&&<p className="pwa-install-help" role="status">{installMode==="chrome"?<>Se Chrome non si apre, usa il menu ⋯ di Threads o Instagram e scegli <b>Apri nel browser</b>. Poi tocca <b>Installa l’app</b> su Pricely.</>:platform==="android"?<>Se non compare la conferma automatica, apri il menu ⋮ di Chrome e seleziona <b>Installa app</b>.</>:platform==="ios"?<>L’installazione su iPhone va confermata dal menu Condividi di Safari: scegli <b>Aggiungi alla schermata Home</b>.</>:<>Usa la funzione <b>Installa pagina come app</b> del browser, se disponibile.</>}</p>}
  <div className="pwa-install-actions">
    {installMode==="chrome"?<a className="primary-button" href={androidChromeInstallLink(location.href)} onClick={()=>{markInstallSeen();setInstallHelp(true)}}><Plus size={16}/> Installa l’app</a>:<button className="primary-button" type="button" onClick={install}><Plus size={16}/> Installa l’app</button>}
    <button className="pwa-install-later" type="button" onClick={closeInstall}>Chiudi</button>
  </div>
</section></div>}
{standalone&&<nav className="app-bottom-nav" aria-label="Navigazione app">
 <button onClick={()=>{clearSearch();setCategory("Tutte");window.scrollTo({top:0,behavior:"smooth"})}}><Home size={21}/><span>Home</span></button>
 <button onClick={appOffers}><Tag size={21}/><span>Offerte</span></button>
 <button onClick={()=>setShowWishlist(true)}><span className="app-nav-icon"><Heart size={21}/>{alertCount>0&&<b>{alertCount}</b>}</span><span>Desideri</span></button>
 <button onClick={enableAlerts}><Bell size={21}/><span>Avvisi</span></button>
</nav>}
</div>}

