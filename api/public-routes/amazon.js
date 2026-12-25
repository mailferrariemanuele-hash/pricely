const TAG="affariradar0b-21";
export default function handler(req,res){
  const asin=String(req.query?.asin||"").trim().toUpperCase();
  const q=String(req.query?.q||"").trim().slice(0,180);
  const destination=/^[A-Z0-9]{10}$/.test(asin)?`https://www.amazon.it/dp/${asin}?tag=${TAG}`:q?`https://www.amazon.it/s?k=${encodeURIComponent(q)}&tag=${TAG}`:`https://www.amazon.it/?tag=${TAG}`;
  res.setHeader("Cache-Control","no-store");res.setHeader("Referrer-Policy","no-referrer");return res.redirect(302,destination);
}