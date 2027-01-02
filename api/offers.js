// Catalogo ufficiale Pricely: Amazon Creators API e feed Awin.
import { awinConfigured, fetchAwinOffers } from '../lib/awin.js';
import { scanTelegramSignals } from '../lib/telegram.js';
import {HOUSEHOLD_CATEGORY,isHouseholdConsumable} from '../lib/household.js';
import {PET_FOOD_CATEGORY,isPetFood} from "../lib/petFood.js";
import {COFFEE_CATEGORY,BABY_CATEGORY,GROCERY_CATEGORY,OFFICE_CATEGORY,HYGIENE_CATEGORY,RECURRING_CATEGORIES,recurringCategory} from "../lib/recurring.js";
export const config = { maxDuration: 60 };

const TAG = process.env.AMAZON_PARTNER_TAG || "affariradar0b-21";
const MARKETPLACE = "www.amazon.it";
const API_URL = "https://creatorsapi.amazon/catalog/v1/searchItems";
const TOKEN_VERSION = process.env.AMAZON_CREATORS_API_VERSION || "3.2";
const TOKEN_URL = TOKEN_VERSION.startsWith("3.1")
  ? "https://api.amazon.com/auth/o2/token"
  : TOKEN_VERSION.startsWith("3.3")
    ? "https://api.amazon.co.jp/auth/o2/token"
    : "https://api.amazon.co.uk/auth/o2/token";

const CATEGORIES = [
  ["Elettronica", "Electronics", "offerte elettronica"],
  ["Casa e cucina", "HomeAndKitchen", "offerte casa cucina"],
  [HOUSEHOLD_CATEGORY, "All", "detersivi"],
  [HOUSEHOLD_CATEGORY, "All", "carta igienica"],
  [PET_FOOD_CATEGORY, "All", "cibo crocchette cani"],
  [PET_FOOD_CATEGORY, "All", "cibo umido gatti"],
  [COFFEE_CATEGORY, "All", "cialde caffè"],
  [BABY_CATEGORY, "All", "pannolini neonato"],
  [GROCERY_CATEGORY, "All", "alimentari dispensa"],
  [OFFICE_CATEGORY, "All", "toner stampante"],
  [HYGIENE_CATEGORY, "All", "igiene personale"],
  ["Informatica", "Computers", "offerte informatica computer"],
  ["Moda", "Fashion", "offerte moda abbigliamento"],
  ["Bellezza e cura persona", "Beauty", "offerte bellezza cura persona"],
  ["Sport e tempo libero", "SportsAndOutdoors", "offerte sport tempo libero"],
  ["Giochi e giocattoli", "ToysAndGames", "offerte giochi giocattoli"],
  ["Auto e moto", "Automotive", "offerte auto moto"],
  ["Altre occasioni", "All", "offerte scontate"]
];

let tokenCache = { value: "", expiresAt: 0 };

function configured() {
  return Boolean(process.env.AMAZON_CREATORS_API_CLIENT_ID && process.env.AMAZON_CREATORS_API_CLIENT_SECRET);
}

async function accessToken() {
  if (tokenCache.value && tokenCache.expiresAt > Date.now() + 60000) return tokenCache.value;
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: process.env.AMAZON_CREATORS_API_CLIENT_ID,
      client_secret: process.env.AMAZON_CREATORS_API_CLIENT_SECRET,
      scope: "creatorsapi::default"
    }),
    signal: AbortSignal.timeout(12000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new Error("Autenticazione Amazon Creators API non riuscita (HTTP " + response.status + "). Verifica le credenziali e la versione regionale.");
  }
  tokenCache = { value: data.access_token, expiresAt: Date.now() + Math.max(60, Number(data.expires_in) || 3600) * 1000 };
  return tokenCache.value;
}

function categoryOf(name, title = "") {
  if(isPetFood(title||name))return PET_FOOD_CATEGORY;
  if(isHouseholdConsumable(title||name))return HOUSEHOLD_CATEGORY;
  const recurring=recurringCategory(title||name);
  if(recurring)return recurring;
  const t = (String(name) + " " + String(title)).toLowerCase();
  if (/smartphone|iphone|televis|\btv\b|oled|qled|cuffie|speaker|console|tablet/.test(t)) return "Elettronica";
  if (/notebook|laptop|computer|monitor|stampante|ssd|mouse|tastiera|router/.test(t)) return "Informatica";
  if (/cucina|friggitrice|aspirapolvere|robot|caff|forno|lavatrice|arredo|casa/.test(t)) return "Casa e cucina";
  if (/profumo|crema|shampoo|rasoio|spazzolino|cosmetic|beauty/.test(t)) return "Bellezza e cura persona";
  if (/scarpe|giacca|pantalon|maglia|abbigliamento|moda|borsa/.test(t)) return "Moda";
  if (/bici|ciclismo|fitness|running|sport|palestra|mtb/.test(t)) return "Sport e tempo libero";
  if (/lego|giocattol|puzzle|playmobil|bambol/.test(t)) return "Giochi e giocattoli";
  if (/auto|moto|pneumatic|dash.?cam|casco/.test(t)) return "Auto e moto";
  return "Altre occasioni";
}

export function mapItem(item, fallbackCategory) {
  const listing = item?.offersV2?.listings?.find(x => x?.price?.money?.amount > 0);
  const current = Number(listing?.price?.money?.amount);
  const basis = Number(listing?.price?.savingBasis?.money?.amount);
  const savingPct = Number(listing?.price?.savings?.percentage);
  const discount = savingPct > 0 ? Math.round(savingPct) : basis > current ? Math.round((1 - current / basis) * 100) : 0;
  const asin = String(item?.asin || "").toUpperCase();
  const title = item?.itemInfo?.title?.displayValue || "";
  if (!/^[A-Z0-9]{10}$/.test(asin) || !title || !(current > 0) || !(discount > 0)) return null;
  const image = item?.images?.primary?.large?.url || item?.images?.primary?.medium?.url || "";
  const petFood=isPetFood(title);
  const household=isHouseholdConsumable(title);
  const recurring=recurringCategory(title);
  if(RECURRING_CATEGORIES.includes(fallbackCategory)&&recurring!==fallbackCategory)return null;
  if(recurring&&(!(basis>current)||!image))return null;
  if(fallbackCategory===PET_FOOD_CATEGORY&&!petFood)return null;
  if(petFood&&(!(basis>current)||!image))return null;
  if(fallbackCategory===HOUSEHOLD_CATEGORY&&!household)return null;
  if(household&&(!(basis>current)||!image))return null;
  return {
    id: asin,
    asin,
    title,
    amazonTitle: title,
    price: current,
    oldPrice: basis > current ? basis : current,
    discount,
    image,
    merchant: "Amazon.it",
    merchantUrl: "https://www.amazon.it/dp/" + asin + "?tag=" + encodeURIComponent(TAG),
    category: petFood?PET_FOOD_CATEGORY:household?HOUSEHOLD_CATEGORY:recurring||fallbackCategory || categoryOf("", title),
    source: "Amazon Creators API",
    sourceMode: "amazon"
  };
}

async function searchItems(keywords, searchIndex = "All", itemCount = 10) {
  const token = await accessToken();
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      "x-marketplace": MARKETPLACE
    },
    body: JSON.stringify({
      keywords,
      searchIndex,
      marketplace: MARKETPLACE,
      partnerTag: TAG,
      itemCount,
      minSavingPercent: 1,
      resources: [
        "images.primary.large",
        "images.primary.medium",
        "itemInfo.title",
        "offersV2.listings.price",
        "offersV2.listings.availability",
        "offersV2.listings.merchantInfo"
      ]
    }),
    signal: AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.errors?.length) {
    const message = data.errors?.[0]?.message;
    throw new Error(message || "Amazon Creators API ha risposto con HTTP " + response.status);
  }
  return data.searchResult?.items || [];
}

export async function searchAmazonProducts(query) {
  if (!configured()) return { offers: [], configured: false, message: "Amazon Creators API non configurata. Il tag affiliato è attivo per i link, ma non sostituisce le credenziali API." };
  const items = await searchItems(query.slice(0, 100), "All", 10);
  const offers = items.map(item => mapItem(item)).filter(Boolean);
  return { offers, configured: true };
}

async function fetchAmazonOffers() {
  if (!configured()) return {offers:[],error:"Amazon Creators API non ancora collegata."};
  try {
    await accessToken();
    const results = await Promise.allSettled(CATEGORIES.map(async ([label,index,keywords]) => {
      const products = await searchItems(keywords,index,10);
      return products.map(item=>mapItem(item,label)).filter(Boolean);
    }));
    const offers = [...new Map(results.flatMap(result=>result.status==="fulfilled"?result.value:[]).map(item=>[item.asin,{...item,observedAt:new Date().toISOString()}])).values()];
    return {offers,error:offers.length?"":"Amazon non ha restituito offerte con sconto verificabile."};
  } catch { return {offers:[],error:"Amazon: impossibile recuperare le offerte ufficiali."}; }
}
export async function collectOffers() {
  const [amazon,awin,telegram] = await Promise.all([
    fetchAmazonOffers(),
    awinConfigured()?fetchAwinOffers().then(offers=>({offers,error:offers.length?"":"Awin: nessuna offerta con sconto verificabile nei cataloghi collegati."})).catch(()=>({offers:[],error:"Awin: feed temporaneamente non disponibile."})):Promise.resolve({offers:[],error:"Awin: in attesa dei feed delle grandi catene affiliate."}),
    scanTelegramSignals(TAG).catch(()=>({signals:[],channels:0}))
  ]);
  const offers=[...amazon.offers,...awin.offers].sort((a,b)=>b.discount-a.discount);
  const sourceCount=Number(amazon.offers.length>0)+Number(awin.offers.length>0);
  return {offers,configured:configured()||awinConfigured(),sourceMode:"amazon-awin",sourceCount,amazonConfigured:configured(),awinConfigured:awinConfigured(),amazonCount:amazon.offers.length,awinCount:awin.offers.length,amazonSignals:telegram.signals,telegramChannels:telegram.channels,message:[amazon.error,awin.error].filter(Boolean).join(" ")};
}
export default async function handler(req,res) {
  const result=await collectOffers();
  res.setHeader("Cache-Control",result.offers.length?"public, max-age=120, s-maxage=120, stale-while-revalidate=180":"no-store");
  return res.status(200).json(result);
}

