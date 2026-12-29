import sharp from 'sharp';
import {money,discount,hashTags,linkFor} from './social.js';
const domains=['media-amazon.com','images-amazon.com','ssl-images-amazon.com','t.me','telesco.pe','telegram.org','cdn-telegram.org','telegram-cdn.org','productserve.com','awin.com','awin1.com','unieuro.it','mediaworld.it','mediaworld.com','mediamarkt.com','cisalfasport.it','toyscenter.it','ovs.it','pinalli.it'];
const allowed=url=>url.protocol==='https:'&&!url.username&&!url.password&&domains.some(h=>url.hostname===h||url.hostname.endsWith('.'+h));
export async function photoBytes(raw){
  let u=new URL(raw);
  for(let i=0;i<4;i++){
    if(!allowed(u))throw Error('Dominio immagine non autorizzato');
    const r=await fetch(u,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'image/*'}});
    if(r.status>=300&&r.status<400&&r.headers.get('location')){u=new URL(r.headers.get('location'),u);continue;}
    if(!r.ok||!r.body||!r.headers.get('content-type')?.startsWith('image/'))throw Error('Foto non disponibile');
    const reader=r.body.getReader(), chunks=[];let total=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>8*1024*1024){await reader.cancel();throw Error('Foto troppo grande');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
    const bytes=Buffer.concat(chunks);
    const meta=await sharp(bytes,{limitInputPixels:30000000}).metadata();
    if(meta.width<100||meta.height<100)throw Error('Foto prodotto insufficiente');
    return bytes;
  }throw Error('Troppi redirect immagine');
}
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
function wrap(str,max,lines){const words=String(str).split(/\s+/),out=[];let cur='';for(const w of words){if(cur&&cur.length+w.length+1>max){out.push(cur);cur='';}cur+=(cur?' ':'')+w.slice(0,max);if(out.length>=lines-1)break;}if(cur)out.push(cur);if(out.join(' ').length<str.length&&out.length)out[out.length-1]=out[out.length-1].slice(0,max-1)+'…';return out.slice(0,lines);}
// Instagram feed: use only the real product photo. Fit within the supported
// 4:5 portrait frame without cropping details or adding overlays/QR/text.
export async function renderProductPhoto(photo){
  return sharp(photo,{limitInputPixels:30000000}).rotate().resize(1080,1350,{fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).jpeg({quality:92,mozjpeg:true}).toBuffer();
}
export async function renderCard({offer:o,date,kind,image}){
  const photo=await photoBytes(image);
  if(kind==='post')return renderProductPhoto(photo);
  const {default:QRCode}=await import('qrcode');
  const story=kind==='story',h=story?1920:1350,w=1080;
  const product=await sharp(photo,{limitInputPixels:30000000}).rotate().resize(880,story?715:560,{fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).jpeg().toBuffer();
  const top=story?340:235, body=story?1110:835;
  const title=wrap(o.title,35,3).map((t,i)=>'<text x="75" y="'+(body+i*55)+'" font-size="46" font-weight="700">'+esc(t)+'</text>').join('');
  const qr=await QRCode.toBuffer(linkFor(o),{width:story?218:178,margin:2,errorCorrectionLevel:'M'});
  const label=o.sourceMode==='telegram-signal'?'PREZZI SEGNALATI':(o.referenceLabel||'PREZZO DI RIFERIMENTO').toUpperCase();
  const dateLabel=date.split('-').reverse().join('.');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="'+h+'" viewBox="0 0 1080 '+h+'"><rect width="1080" height="'+h+'" fill="#17132d"/><rect x="45" y="'+(top-20)+'" width="990" height="'+(story?755:600)+'" rx="33" fill="#ffffff"/><g font-family="DejaVu Sans,sans-serif" fill="#fff"><text x="70" y="'+(story?180:100)+'" font-size="60" font-weight="bold">pricely.</text><text x="72" y="'+(story?240:162)+'" font-size="32" fill="#c6a9ff">BOMBA DELLA GIORNATA · '+dateLabel+'</text><rect x="725" y="'+(story?135:68)+'" width="290" height="106" rx="36" fill="#dc244d"/><text x="870" y="'+(story?208:141)+'" text-anchor="middle" font-size="66" font-weight="bold">-'+discount(o)+'%</text>'+title+'<text x="75" y="'+(body+190)+'" font-size="76" font-weight="bold" fill="#b5f5cf">'+esc(money(o.price))+'</text><text x="75" y="'+(body+235)+'" font-size="32" fill="#d5c9e8">Invece di '+esc(money(o.oldPrice))+' · '+esc(o.merchant)+'</text><text x="75" y="'+(body+274)+'" font-size="24" fill="#d5c9e8">'+esc(label.slice(0,62))+' · Prezzo da verificare</text>'+ (story?'<text x="75" y="1460" font-size="40" font-weight="bold">Apri pricely.site</text><text x="75" y="1513" font-size="35" fill="#d2bbff">Scarica l’app dal sito</text><text x="75" y="1570" font-size="27">Scansiona il QR del prodotto</text><text x="75" y="1650" font-size="26">'+esc(hashTags(o))+'</text><text x="75" y="1700" font-size="23" fill="#d2bbff">Pubblicità · link affiliati sul sito</text>':'<text x="75" y="1190" font-size="41" font-weight="bold">Scopri l’offerta su pricely.site</text><text x="75" y="1245" font-size="26" fill="#d2bbff">Pubblicità · link affiliati sul sito</text>')+'</g></svg>';
  const layer=[{input:product,left:100,top}];
  layer.push({input:qr,left:story?784:837,top:story?1420:1130});
  return sharp(Buffer.from(svg)).composite(layer).jpeg({quality:88}).toBuffer();
}
