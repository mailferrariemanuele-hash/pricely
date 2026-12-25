export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  const response = await getOffers();
  const data = await response.json();
  const cacheControl = response.headers.get("Cache-Control");
  if (cacheControl) res.setHeader("Cache-Control", cacheControl);
  return res.status(response.status).json(data);
}

const CHANNELS = [
  "amazonofferte3",
  "true40offerte",
  "true40_tech",
  "true40_home",
  "true40_spesa",
  "true40_sport_hobby",
  "offertepuntotech",
  "casaofferte",
  "canaleoffertetecnologia",
  "googlehomeitaliachannel",
  "pricechangetrovofferte",
  "offertetostetop",
  "PianetaDeals",
  "ultimaofferta",
  "topdealsitalia",
  "techdeals_italia",
  "offerte_casa",
];
const TRACKING_ID = "affariradar0b-21";
const MAX_AGE_MS = 4 * 24 * 60 * 60 * 1000;

function decodeHtml(value = "") {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function plainText(value = "") {
  return decodeHtml(value.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/[\u200b\uFEFF]/g, "").replace(/[ \t]+/g, " ").replace(/\n\s*/g, "\n").trim();
}
function moneyFrom(text, pattern) {
  const match = text.match(pattern);
  if (!match) return null;
  const n = Number(match[1].replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}
function isTelevisionTitle(title) {
  const t = title.toLowerCase();
  if (/fire tv stick|soundbar|altoparlanti|speaker|telecomando|staffa|supporto tv|cavo hdmi|tastiera|monitor/.test(t)) return false;
  return /smart tv|televisore|television|\btv\b/.test(t)
    || (/(?:oled|qled|mini led)/.test(t) && /\b(?:43|50|55|65|75|85|4k)\b/.test(t));
}
function categoryFor(title) {
  const t = title.toLowerCase();
  if (/smartphone|iphone|samsung galaxy|xiaomi|tablet|televis|\btv\b|oled|qled|soundbar|cuffie|auricolari|altoparlanti|speaker|microfono|fotocamera|smartwatch|console|playstation|xbox|nintendo/.test(t)) return "Elettronica";
  if (/notebook|laptop|computer|pc desktop|monitor|stampante|ssd|hard.?disk|ram |scheda video|router|modem|tastiera|mouse|nas |informatica/.test(t)) return "Informatica";
  if (/aspirapolvere|robot aspir|friggitrice|air fryer|macchina caff|caffettiera|frullatore|forno|microonde|pentole|padelle|utensili cucina|lenzuola|asciugamani|lampad|arred|casa|pulizia|detersiv|lavatrice|lavastoviglie/.test(t)) return "Casa e cucina";
  if (/profumo|crema|shampoo|make.?up|rasoio|spazzolino|skincare|beauty|trucchi|capelli|epilatore|cura del corpo/.test(t)) return "Bellezza e cura persona";
  if (/puma|nike|adidas|under armour|scarpe running|scarpe sportive|abbigliamento sportivo|maglia tecnica|pantaloncini sport|leggings/.test(t)) return "Sport e tempo libero";
  if (/scarpe|sneaker|maglia|maglione|pantalon|giacca|felpa|camicia|vestito|borsa|zaino|orologio|abbigliamento|moda|jeans|calvin klein|tommy hilfiger|levi.s/.test(t)) return "Moda";
  if (/bici|bicicletta|ciclismo|ciclocomputer|mtb|palestra|fitness|running|sport|manubri|tapis roulant|pallone|scarpe running/.test(t)) return "Sport e tempo libero";
  if (/lego|giocattol|bambol|puzzle|giochi da tavolo|playmobil|modellino/.test(t)) return "Giochi e giocattoli";
  if (/auto|automobil|moto|casco|interfono|motocicl|pneumatic|dash cam|caricabatterie auto|accessori auto/.test(t)) return "Auto e moto";
  if (/utensil|avvitatore|trapano|idropul|fai da te|compressore|cacciavite|chiavi a bussola/.test(t)) return "Casa e cucina";
  return "Altre occasioni";
}
function extractAsin(value) {
  const decoded = decodeURIComponent(String(value || "").replace(/&amp;/g, "&"));
  const direct = decoded.match(/amazon\.(?:it|com)\/(?:[^\s"'?]*?\/)?(?:dp|gp\/product)\/([A-Z0-9]{10})/i)
    || decoded.match(/\/dp\/([A-Z0-9]{10})/i);
  if (direct) return direct[1].toUpperCase();
  try {
    const u = new URL(value);
    const nested = u.searchParams.get("ar_su") || u.searchParams.get("url") || "";
    if (nested) return extractAsin(nested);
  } catch { /* not a URL */ }
  return null;
}
async function resolveAsin(link) {
  const direct = extractAsin(link);
  if (direct) return direct;
  let host = "";
  try { host = new URL(link).hostname.toLowerCase(); } catch { return null; }
  if (!["amzlink.to", "www.amzlink.to", "ofclub.click", "www.ofclub.click", "amzn.to", "www.amzn.to", "tidd.ly", "www.tidd.ly"].includes(host)) return null;
  try {
    const response = await fetch(link, {
      method: "HEAD",
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; PricelyOffers/1.0)" },
      signal: AbortSignal.timeout(7000),
    });
    const finalUrl = response.url || "";
    const finalHost = new URL(finalUrl).hostname.toLowerCase();
    if (!finalHost.endsWith("amazon.it") && !finalHost.endsWith("amazon.com")) return null;
    return extractAsin(finalUrl);
  } catch { return null; }
}
function extractTelegramImage(chunk) {
  const candidates = [];
  const patterns = [
    /background-image\s*:\s*url\((?:["']?)(https?:\/\/[^"'\s)]+|\/\/[^"'\s)]+)(?:["']?)\)/gi,
    /<(?:img|source)\b[^>]*(?:src|data-src|srcset)="([^"]+)"/gi,
    /<meta\b[^>]*property="og:image"[^>]*content="([^"]+)"/gi,
  ];
  for (const pattern of patterns) {
    for (const match of chunk.matchAll(pattern)) {
      const raw = decodeHtml(match[1] || "").trim();
      const url = raw.split(/\s+/)[0].replace(/[),;]+$/, "");
      try {
        const parsed = new URL(url.startsWith("//") ? "https:" + url : url);
        const host = parsed.hostname.toLowerCase();
        const isTelegramPhoto = (
          host === "telesco.pe" || host.endsWith(".telesco.pe")
          || host === "cdn-telegram.org" || host.endsWith(".cdn-telegram.org")
          || host.endsWith(".telegram-cdn.org")
        ) && /\/file\//i.test(parsed.pathname) && !/\/img\/emoji\//i.test(parsed.pathname);
        const isAmazonPhoto = (
          host === "m.media-amazon.com" || host.endsWith(".media-amazon.com")
          || host === "images-amazon.com" || host.endsWith(".images-amazon.com")
        ) && /\.(?:jpe?g|png|webp)(?:$|\/)/i.test(parsed.pathname);
        if (parsed.protocol === "https:" && (isTelegramPhoto || isAmazonPhoto)) candidates.push(parsed.href);
      } catch { /* ignore malformed image URLs */ }
    }
  }
  return candidates[0] || "";
}

function parseChannel(html, channel) {
  const chunks = html.split(/<div class="tgme_widget_message_wrap js-widget_message_wrap">/i).slice(1);
  return chunks.map((chunk) => {
    const post = chunk.match(/data-post="[^"]+\/(\d+)"/i)?.[1];
    const messageHtml = chunk.match(/<div class="tgme_widget_message_text js-message_text"[^>]*>([\s\S]*?)<\/div>/i)?.[1] || "";
    if (!post || !messageHtml) return null;
    const links = [...messageHtml.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)].map(m => decodeHtml(m[1]));
    const amazonLink = links.find(url => /amazon\.(?:it|com)\//i.test(url))
      || links.find(url => /^(https?:\/\/)?(amzlink\.to|ofclub\.click|amzn\.to|tidd\.ly)\//i.test(url));
    if (!amazonLink) return null;
    const text = plainText(messageHtml);
    // I link abbreviati non sono titoli: rimuoviamo gli anchor prima di cercare il nome articolo.
    const messageWithoutLinks = messageHtml.replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, " ");
    const titleText = plainText(messageWithoutLinks);
    const lines = titleText.split("\n").map(v => v.trim()).filter(Boolean);
    const isPromoHeading = (value) => /(?:miglior[ie]\s+offert|offert[ae].{0,45}\b(?:20\d{2}|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)|occasioni del giorno|super offerte|top offerte|le occasioni|offerte amazon)/i.test(value)
      || /\b(?:20\d{2}|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b/i.test(value) && value.length < 65;
    const isProductCandidate = (value) => value.length > 10 && value.length < 180
      && !/^(?:https?:\/\/|www\.)/i.test(value)
      && !/(?:amzlink\.to|amzn\.to|ofclub\.click|tidd\.ly|€|%|invece di|prezzo|risparmio|acquista ora|lo paghi|sconto|offert[ae]|amazon|telegram)/i.test(value)
      && !isPromoHeading(value);
    const previewTitleRaw = chunk.match(/class="link_preview_title"[^>]*>([\s\S]*?)<\/div>/i)?.[1] || "";
    const previewTitle = plainText(previewTitleRaw.replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, " "));
    const bolds = [...messageWithoutLinks.matchAll(/<b[^>]*>([\s\S]*?)<\/b>/gi)].map(m => plainText(m[1]))
      .filter(isProductCandidate);
    const title = ([previewTitle, ...bolds, ...lines].find(isProductCandidate) || "").slice(0, 180);
    if (!title) return null;
    const price = moneyFrom(text, /(?:lo paghi|prezzo attuale|in offerta|a soli|solo|💶|💰|‼️)\s*[:：]?\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*€/i)
      || moneyFrom(text, /(\d{1,5}(?:[.,]\d{1,2})?)\s*€\s*(?:invece di|anziché)/i);
    const oldPrice = moneyFrom(text, /(?:invece di|anziché|prezzo precedente|prima)\s*[:：]?\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*€/i);
    const explicitDiscount = Number(text.match(/(?:sconto|risparmio)?\s*[-(]\s*(\d{1,2})\s*%/i)?.[1])
      || Number(text.match(/sconto(?: del)?\s*(\d{1,2})\s*%/i)?.[1]) || null;
    const discount = explicitDiscount || (oldPrice && price && oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : null);
    if (!price || !oldPrice || oldPrice <= price || !discount || discount < 5 || discount > 95) return null;
    const time = chunk.match(/<time[^>]*datetime="([^"]+)"/i)?.[1] || null;
    const publishedAt = time && Number.isFinite(Date.parse(time)) ? new Date(time).toISOString() : null;
    if (publishedAt && Date.now() - Date.parse(publishedAt) > MAX_AGE_MS) return null;
    const image = extractTelegramImage(chunk);
    return {
      post, asin: extractAsin(amazonLink), amazonLink, title, price, oldPrice, discount: Math.min(95, discount),
      currency: "EUR", image: image ? decodeHtml(image) : "", source: channel,
      sourceUrl: "https://t.me/" + channel + "/" + post, publishedAt,
    };
  }).filter(Boolean);
}
async function fetchChannel(channel) {
  const all = [];
  let before = null;
  for (let page = 0; page < 3; page += 1) {
    const url = "https://t.me/s/" + channel + (before ? "?before=" + before : "");
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; PricelyOffers/1.0)", Accept: "text/html" },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) break;
    const html = await response.text();
    const parsed = parseChannel(html, channel);
    all.push(...parsed);
    const ids = [...html.matchAll(/data-post="[^"]+\/(\d+)"/g)].map(m => Number(m[1]));
    if (!ids.length) break;
    const oldest = Math.min(...ids);
    if (!Number.isFinite(oldest) || oldest <= 0 || before === oldest) break;
    before = oldest;
  }
  return all;
}
async function fetchAmazonProductDetails(asin) {
  if (!/^[A-Z0-9]{10}$/.test(String(asin || ""))) return { image: "", title: "" };
  try {
    const response = await fetch("https://www.amazon.it/dp/" + asin, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
        "Accept-Language": "it-IT,it;q=0.9",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) return { image: "", title: "" };
    const html = await response.text();
    const titleHtml = html.match(/<span[^>]*id=["']productTitle["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] || "";
    const title = plainText(titleHtml).slice(0, 240);
    const landingTag = html.match(/<img\b(?=[^>]*\bid=["']landingImage["'])[^>]*>/i)?.[0] || "";
    const attribute = (tag, name) => tag.match(new RegExp(name + "=[\"']([^\"']+)[\"']", "i"))?.[1] || "";
    const dynamicImages = attribute(landingTag, "data-a-dynamic-image");
    let dynamicCandidates = [];
    if (dynamicImages) {
      try {
        const dimensions = JSON.parse(decodeHtml(dynamicImages));
        dynamicCandidates = Object.keys(dimensions).sort((a, b) => {
          const da = dimensions[a] || [0, 0], db = dimensions[b] || [0, 0];
          return (db[0] * db[1]) - (da[0] * da[1]);
        });
      } catch { /* malformed dynamic image metadata */ }
    }
    const candidates = [
      attribute(landingTag, "data-old-hires"),
      attribute(landingTag, "src"),
      ...dynamicCandidates,
      html.match(/"hiRes"\s*:\s*"([^"]+)"/i)?.[1],
      html.match(/"large"\s*:\s*"([^"]+)"/i)?.[1],
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i)?.[1],
    ];
    for (const candidate of candidates) {
      if (!candidate) continue;
      const image = decodeHtml(candidate.replace(/\\u0026/g, "&").replace(/\\\\/g, ""));
      try {
        const url = new URL(image);
        const isAmazonImage = url.protocol === "https:"
          && (url.hostname === "m.media-amazon.com" || url.hostname.endsWith(".media-amazon.com"))
          && /\/images\/I\//i.test(url.pathname);
        if (isAmazonImage) return { image: url.href, title };
      } catch { /* ignore invalid image URLs */ }
    }
    return { image: "", title };
  } catch { /* Amazon page unavailable, keep Telegram image fallback */ }
  return { image: "", title: "" };
}

async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await mapper(items[index]);
    }
  }));
  return results;
}

async function getOffers() {
    try {
      const sourceResults = await Promise.allSettled(CHANNELS.map(fetchChannel));
      const candidates = sourceResults.flatMap(r => r.status === "fulfilled" ? r.value : []).slice(0, 180);
      const resolved = await mapLimit(candidates, 12, async (offer) => ({
        ...offer, asin: offer.asin || await resolveAsin(offer.amazonLink),
      }));
      // Recupera la foto ufficiale dalla pagina prodotto Amazon tramite ASIN.
      // Si limita il numero di richieste per contenere tempi e carico del feed.
      const needingAmazonImage = resolved.filter(offer => offer.asin).slice(0, 40);
      const amazonDetails = await mapLimit(needingAmazonImage, 6, async offer => ({
        asin: offer.asin, ...(await fetchAmazonProductDetails(offer.asin)),
      }));
      const detailsByAsin = new Map(amazonDetails.map(item => [item.asin, item]));
      for (const offer of resolved) {
        const details = offer.asin ? detailsByAsin.get(offer.asin) : null;
        if (details?.image) offer.image = details.image;
        if (details?.title) offer.amazonTitle = details.title;
      }
      const unique = new Map();
      for (const offer of resolved) {
        if (!offer.asin) continue;
        const clean = {
          id: offer.asin, asin: offer.asin, title: offer.title, amazonTitle: offer.amazonTitle || "", price: offer.price, oldPrice: offer.oldPrice,
          discount: offer.discount, currency: "EUR", image: offer.image
            ? "/api/public-routes/product-image?url=" + encodeURIComponent(offer.image) : "",
          merchant: "Amazon.it", merchantUrl: "https://www.amazon.it/dp/" + offer.asin + "?tag=" + TRACKING_ID,
          searchTerm: offer.title, category: categoryFor(offer.title), source: offer.source,
          sourceUrl: offer.sourceUrl, publishedAt: offer.publishedAt,
        };
        const existing = unique.get(clean.asin);
        if (!existing || (Date.parse(clean.publishedAt || 0) > Date.parse(existing.publishedAt || 0))) unique.set(clean.asin, clean);
      }
      const offers = [...unique.values()].sort((a, b) =>
        (Date.parse(b.publishedAt || 0) || 0) - (Date.parse(a.publishedAt || 0) || 0)).slice(0, 500);
      return Response.json({
        offers, configured: true, updatedAt: new Date().toISOString(), sourceMode: "multi-public-telegram",
        sourceCount: CHANNELS.length, scannedPosts: candidates.length,
        message: offers.length ? "" : "In questo momento le fonti pubbliche non hanno offerte recenti con prezzi e sconti leggibili.",
      }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=300" } });
    } catch {
      return Response.json({ offers: [], configured: false, message: "Fonti offerte momentaneamente non raggiungibili. Riprova tra poco." },
        { status: 502, headers: { "Cache-Control": "no-store" } });
    }
}
