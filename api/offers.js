// Pricely: official sources only. Never fall back to Telegram or deal aggregators.
// Awin: AWIN_PRODUCT_FEED_URL must be the CSV URL generated in MyAwin > Toolbox > Create-a-Feed.
// Amazon Creators API is a separate integration and remains disabled until its approved credentials
// and request signing are configured.
export const config = { maxDuration: 60 };

function decode(value = "") {
  return String(value).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function parseCsv(input) {
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i], next = input[i + 1];
    if (c === '"' && quoted && next === '"') { cell += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (c === ',' && !quoted) { row.push(cell); cell = ""; }
    else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && next === '\n') i++;
      row.push(cell); if (row.some(v => v.trim())) rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  if (!rows.length) return [];
  const headers = rows.shift().map(v => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
  return rows.map(values => Object.fromEntries(headers.map((h, i) => [h, (values[i] || "").trim()])));
}
function field(row, names) { for (const name of names) if (row[name]) return row[name]; return ""; }
function price(value) {
  const raw = String(value || "").replace(/[^0-9,.-]/g, "");
  const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? n : null;
}
function category(name, description = "") {
  const t = (name + " " + description).toLowerCase();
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
async function getAwinOffers() {
  const url = process.env.AWIN_PRODUCT_FEED_URL;
  if (!url) return [];
  const response = await fetch(url, { headers: { Accept: "text/csv,application/csv,text/plain,*/*" }, signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error("Download feed Awin non riuscito: HTTP " + response.status);
  const rows = parseCsv(await response.text());
  return rows.map((r, index) => {
    const title = decode(field(r, ["product_name", "productname", "name", "title"]));
    const current = price(field(r, ["search_price", "store_price", "price", "current_price"]));
    const old = price(field(r, ["rrp_price", "retail_price", "original_price", "old_price"]));
    const deeplink = field(r, ["aw_deep_link", "deep_link", "deeplink", "affiliate_url"]);
    const image = field(r, ["merchant_image_url", "image_url", "image", "large_image"]);
    const merchant = decode(field(r, ["merchant_name", "merchant", "advertiser_name"]));
    if (!title || !current || !deeplink || !/^https:\/\//i.test(deeplink)) return null;
    const discount = old && old > current ? Math.round((1 - current / old) * 100) : 0;
    return {
      id: "awin-" + (field(r, ["aw_product_id", "product_id", "id"]) || index),
      title, price: current, oldPrice: old || current, discount, currency: "EUR",
      image, merchant, merchantUrl: deeplink,
      category: category(field(r, ["merchant_category", "category_name", "category"]), title),
      source: "Awin product feed", sourceMode: "awin", asin: ""
    };
  }).filter(Boolean);
}
export default async function handler(req, res) {
  try {
    const awinOffers = await getAwinOffers();
    // Amazon Creators API needs the approved account credentials plus signed requests.
    // Do not mark it as connected merely because environment variables happen to exist.
    const offers = awinOffers;
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300, stale-while-revalidate=300");
    return res.status(200).json({
      offers, configured: awinOffers.length > 0, sourceMode: "amazon-awin-only",
      sourceCount: awinOffers.length ? 1 : 0,
      awinConfigured: Boolean(process.env.AWIN_PRODUCT_FEED_URL),
      amazonConfigured: false,
      message: offers.length ? "" : (!process.env.AWIN_PRODUCT_FEED_URL
        ? "Feed Awin non configurato. Amazon Creators API deve ancora essere collegata con credenziali approvate. Nessuna fonte alternativa viene usata."
        : "Il feed Awin non contiene offerte valide. Amazon Creators API deve ancora essere collegata.")
    });
  } catch (error) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ offers: [], configured: false, sourceMode: "amazon-awin-only", message: error.message || "Errore nel recupero del feed Awin." });
  }
}
