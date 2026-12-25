export default async function handler(req, res) {
  const feedUrl = process.env.PRICELY_FEED_URL;
  if (!feedUrl) return res.status(200).json({ offers: [], configured: false, message: 'Feed offerte non ancora configurato.' });
  try {
    const response = await fetch(feedUrl, { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`Feed HTTP ${response.status}`);
    const payload = await response.json();
    const offers = Array.isArray(payload) ? payload : (payload.offers || payload.items || []);
    return res.status(200).json({ offers, configured: true });
  } catch (error) {
    return res.status(502).json({ offers: [], configured: true, error: 'Feed offerte temporaneamente non disponibile.' });
  }
}
