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
import glyphFonts from './tiktok-glyphs.js';

// Text drawn as bundled vector glyphs: never depends on server fonts.
const clean=s=>Array.from(String(s??'').normalize('NFC').replace(/\s+/g,' ').trim(),c=>glyphFonts.regular.glyphs[c]?c:({'–':'-','—':'-','’':"'",'“':'"','”':'"','…':'...'}[c]||' ')).join('').replace(/\s+/g,' ');
function measure(s,size,bold=true){
  const f=bold?glyphFonts.bold:glyphFonts.regular;
  return Array.from(s).reduce((a,c)=>a+(f.glyphs[c]||f.glyphs[' '])[0],0)*size/f.units;
}
function text(x,y,size,value,color='#ffffff',bold=true,max=Infinity,anchor='start'){
  const s=clean(value),f=bold?glyphFonts.bold:glyphFonts.regular;
  size=Math.min(size,size*max/Math.max(1,measure(s,size,bold)));
  const scale=size/f.units, width=measure(s,size,bold),left=anchor==='middle'?x-width/2:x;
  let offset=0;
  const paths=Array.from(s,c=>{const [w,p]=f.glyphs[c]||f.glyphs[' '];const result=p?'<path transform="translate('+offset+' 0)" d="'+p+'"/>':'';offset+=w;return result;}).join('');
  return '<g fill="'+color+'" transform="translate('+left+' '+y+') scale('+scale+' '+(-scale)+')">'+paths+'</g>';
}
function wrapTitle(value,size,max,limit){
  const words=clean(value).split(' '),lines=[];
  let line='';
  for(const word of words){
    if(line&&measure(line+' '+word,size)>max){lines.push(line);line='';}
    line+=(line?' ':'')+word;
  }
  if(line)lines.push(line);
  if(lines.length>limit){
    lines.length=limit;
    while(measure(lines[limit-1]+'...',size)>max&&lines[limit-1].length>1)lines[limit-1]=lines[limit-1].slice(0,-1);
    lines[limit-1]=lines[limit-1].trim()+'...';
  }
  return lines;
}
export async function renderProductPhoto(photo){
  return sharp(photo,{limitInputPixels:30000000}).rotate().resize(1080,1350,{fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).jpeg({quality:92,mozjpeg:true}).toBuffer();
}
export async function renderStoryPhoto({offer:o,date},photo,qr){
  const w=1080,h=1920;
  const product=await sharp(photo,{limitInputPixels:30000000}).rotate().resize(900,470,{fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).png().toBuffer();
  const old=money(o.oldPrice),now=money(o.price),saving=money(Number(o.oldPrice)-Number(o.price));
  const title=wrapTitle(String(o.title??'').replace(/https?:\/\/\S+|\b(?:www\.)?amazon\.it\b/gi,''),46,920,3).map((t,i)=>text(75,881+i*54,46,t,'#fff',true,920)).join('');
  const dateLabel=date.split('-').reverse().join('/');
  const oldWidth=measure(old,42,false);
  const observed=new Date(o.observedAt);
  const observedLabel=Number.isFinite(observed.getTime())?'Rilevato il '+new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit'}).format(observed)+' · ':'';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">'
    +'<rect width="1080" height="1920" fill="#17132d"/>'
    +text(72,218,58,'pricely.','#fff',true)
    +text(72,273,31,'BOMBA DELLA GIORNATA · '+dateLabel,'#d0baff',true,640)
    +'<rect x="755" y="169" width="255" height="106" rx="33" fill="#d4ff53"/>'
    +text(882.5,242,65,'-'+discount(o)+'%','#211333',true,218,'middle')
    +'<rect x="55" y="310" width="970" height="515" rx="34" fill="#fff"/>'
    +title
    +text(75,1055,36,'Invece di','#d0baff',false)
    +text(280,1055,42,old,'#ded1f1',false,700)
    +'<line x1="280" y1="1041" x2="'+(280+Math.min(oldWidth,700))+'" y2="1041" stroke="#ded1f1" stroke-width="3"/>'
    +text(75,1157,89,now,'#ffffff',true,900)
    +'<rect x="75" y="1192" width="930" height="79" rx="23" fill="#d4ff53"/>'
    +text(540,1245,43,'Risparmi '+saving,'#211333',true,850,'middle')
    +'<rect x="55" y="1291" width="970" height="286" rx="32" fill="#291b4c"/>'
    +text(79,1360,46,'https://pricely.site','#ffffff',true,630)
    +text(79,1428,37,'Installa l’app dal sito','#d4ff53',true,640)
    +text(79,1489,29,'Scansiona il QR del prodotto','#e1d3fa',false,630)
    +text(75,1612,28,observedLabel+'Prezzi e disponibilità possono variare.','#e0d1f6',false,930)
    +text(75,1650,27,'Pubblicità · link affiliati sul sito','#e0d1f6',false,930)
    +text(79,1543,25,hashTags(o),'#c6a9ff',true,630)
    +'</svg>';
  return sharp(Buffer.from(svg)).composite([{input:product,left:90,top:332},{input:qr,left:742,top:1306}]).jpeg({quality:94,mozjpeg:true}).toBuffer();
}
export async function renderCard({offer:o,date,kind,image}){
  const photo=await photoBytes(image);
  if(kind==='post')return renderProductPhoto(photo);
  const {default:QRCode}=await import('qrcode');
  const qr=await QRCode.toBuffer(linkFor(o),{width:256,margin:4,errorCorrectionLevel:'M'});
  return renderStoryPhoto({offer:o,date},photo,qr);
}
