const ALLOWED = ["t.me","telesco.pe","telegram.org","cdn-telegram.org","telegram-cdn.org","media-amazon.com","images-amazon.com"];
function allowed(host){const h=host.toLowerCase();return ALLOWED.some(d=>h===d||h.endsWith("."+d));}
export default async function handler(req,res){
  const requested=String(req.query?.url||"");
  if(!requested||requested.length>4096)return res.status(400).send("Missing image URL");
  let source;try{source=new URL(requested);if(source.protocol!=="https:"||!allowed(source.hostname))return res.status(403).send("Image host not allowed");}catch{return res.status(400).send("Invalid image URL");}
  try{
    const upstream=await fetch(source.href,{headers:{"User-Agent":"Mozilla/5.0 (compatible; PricelyImage/1.0)",Accept:"image/avif,image/webp,image/apng,image/*,*/*;q=0.8"},signal:AbortSignal.timeout(10000)});
    let finalUrl;try{finalUrl=new URL(upstream.url||source.href)}catch{return res.status(502).send("Invalid image response")}
    if(!upstream.ok||!allowed(finalUrl.hostname))return res.status(502).send("Image unavailable");
    const type=upstream.headers.get("content-type")||"";if(!type.toLowerCase().startsWith("image/"))return res.status(415).send("Not an image");
    res.setHeader("Content-Type",type);res.setHeader("Cache-Control","public, max-age=86400, stale-while-revalidate=604800");res.setHeader("X-Content-Type-Options","nosniff");
    const bytes=Buffer.from(await upstream.arrayBuffer());return res.status(200).send(bytes);
  }catch{return res.status(502).send("Image fetch failed")}
}