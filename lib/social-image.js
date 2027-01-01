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

// A single visual identity, with only the canvas and safe margins changing
// between feed/Threads, TikTok photo mode and Stories.
const WHITE='#ffffff', PURPLE='#7635e6', PANEL='#271e3e', LIME='#d4ff53', INK='#211333', LIGHT='#dfd1f6';
const layouts={
  post:{w:1080,h:1350,x:42,width:996,headerY:74,photoX:75,photoY:125,photoW:930,photoH:668,badgeX:45,badgeY:107,panelY:812,panelH:441,footerY:1284},
  tiktok:{w:1080,h:1920,x:44,width:884,headerY:208,photoX:69,photoY:253,photoW:834,photoH:739,badgeX:48,badgeY:248,panelY:1025,panelH:463,footerY:1526},
  story:{w:1080,h:1920,x:46,width:988,headerY:208,photoX:75,photoY:243,photoW:930,photoH:599,badgeX:49,badgeY:241,panelY:865,panelH:424,footerY:1620}
};
// Compact, factual product labels: translate the object type only when the
// source title explicitly names it; preserve brand/model and never invent features.
export function shortProductTitle(value){
  const title=String(value??'').normalize('NFC')
    .replace(/https?:\/\/\S+/gi,' ')
    .replace(/^(?:(?:offerta|sconto|bomba|errore di prezzo|super offerta|occasione)(?:\s+del giorno)?\s*[:!–—-]+\s*)+/i,'')
    .replace(/\([^)]*\)|\[[^\]]*\]/g,' ')
    .replace(/\s+/g,' ').trim();
  if(/\bsamsung\b/i.test(title)&&/\b(?:fabric\s+band|watch\s+band|cinturino)\b/i.test(title)&&/\bgalaxy\s+watch/i.test(title)){
    return 'Cinturino Samsung Galaxy Watch';
  }
  // Prefer the informative leading product phrase; drop trailing colour/spec lists.
  const parts=title.split(/\s*[|;,]\s*|\s+[–—-]\s+/).filter(Boolean);
  const primary=parts[0]||title;
  let words=primary.split(/\s+/).filter(Boolean);
  // A brand-only first segment is not enough to identify an item.
  if(words.length<3 && parts.length>1) words=title.replace(/[|;,]/g,' ').split(/\s+/).filter(Boolean);
  const stop=/^(?:per|con|da|di|del|della|in|e|a|the|for|with|and)$/i;
  const labels=words.slice(0,5);
  while(labels.length>1&&stop.test(labels.at(-1)))labels.pop();
  if(labels.length<3&&words.length>labels.length)labels.push(...words.slice(labels.length,4));
  return labels.join(' ').slice(0,90).trim()||'';
}
function observedText(o){
  const d=new Date(o.observedAt);
  const stamp=Number.isFinite(d.getTime())?new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit'}).format(d):'';
  return stamp?'Rilevato il '+stamp+' · Prezzi e disponibilità possono variare.':'Prezzi e disponibilità possono variare.';
}
function rect(x,y,width,height,rx,fill){
  return '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" rx="'+rx+'" fill="'+fill+'"/>';
}
export async function renderProductPhoto(photo){
  return sharp(photo,{limitInputPixels:30000000}).rotate().resize(1080,1350,{fit:'contain',background:WHITE}).flatten({background:WHITE}).jpeg({quality:92,mozjpeg:true}).toBuffer();
}
export async function renderOfferPhoto({offer:o,kind='post'},photo,qr){
  const cfg=layouts[kind];
  if(!cfg)throw Error('Formato immagine social non valido');
  const current=Number(o.price),previous=Number(o.oldPrice);
  if(!Number.isFinite(current)||!Number.isFinite(previous)||current<=0||previous<=current||discount(o)<=0||discount(o)>=100)throw Error('Prezzi offerta non validi');
  const {w,h,x,width,headerY,photoX,photoY,photoW,photoH,badgeX,badgeY,panelY,panelH,footerY}=cfg;
  const product=await sharp(photo,{limitInputPixels:30000000}).rotate().resize(photoW,photoH-66,{fit:'contain',background:WHITE}).flatten({background:WHITE}).png().toBuffer();
  const old=money(previous),now=money(current),saving=money(previous-current);
  const l=x+46,inner=width-92,oldSize=Math.min(56,56*inner/Math.max(1,measure(clean(old),56,false)));
  const oldBaseline=panelY+137,oldWidth=measure(clean(old),oldSize,false),saveY=panelY+panelH-110;
  // Product photo is composited first; discount badge and text are paths
  // on a transparent overlay, just as in the approved style.
  const base=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect width="'+w+'" height="'+h+'" fill="#fff"/></svg>');
  let overlay=text(x+12,headerY,56,'https://pricely.site',PURPLE,true,width-24)
    +rect(badgeX,badgeY,330,127,40,LIME)
    +text(badgeX+165,badgeY+89,82,'−'+discount(o)+'%',INK,true,278,'middle')
    +text(x+width/2,panelY-27,45,shortProductTitle(o.title),INK,true,width-48,'middle')
    +rect(x,panelY,width,panelH,48,PANEL)
    +text(l,panelY+64,34,'PREZZO ORIGINALE',LIGHT,true,inner)
    +text(l,oldBaseline,oldSize,old,LIGHT,false,inner)
    +'<line x1="'+(l-5)+'" y1="'+(oldBaseline-19)+'" x2="'+(l+oldWidth+5)+'" y2="'+(oldBaseline-19)+'" stroke="'+LIGHT+'" stroke-width="4"/>'
    +text(l,panelY+195,34,'PREZZO SCONTATO',LIGHT,true,inner)
    +text(l,panelY+299,96,now,WHITE,true,inner)
    +rect(l,saveY,inner,83,25,LIME)
    +text(x+width/2,saveY+55,45,'Risparmio '+saving,INK,true,inner-34,'middle');
  if(kind==='story'){
    if(!qr)throw Error('QR della storia mancante');
    overlay+=rect(x,1320,width,262,34,'#f3edff')
      +text(l,1388,39,'Installa l’app dal sito',PURPLE,true,620)
      +text(l,1447,29,'Scansiona il QR del prodotto',INK,false,620)
      +text(l,1507,26,hashTags(o),PURPLE,true,620);
  }
  overlay+=text(x+12,footerY,25,observedText(o),'#4c405c',false,width-24)
    +text(x+12,footerY+36,23,'Pubblicità · link di affiliazione sul sito','#4c405c',false,width-24);
  const layer=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+overlay+'</svg>');
  const composites=[{input:product,left:photoX,top:photoY},{input:layer,left:0,top:0}];
  if(kind==='story')composites.push({input:qr,left:758,top:1325});
  return sharp(base).composite(composites).flatten({background:WHITE}).jpeg({quality:94,mozjpeg:true}).toBuffer();
}
export async function renderStoryPhoto(data,photo,qr){
  return renderOfferPhoto({...data,kind:'story'},photo,qr);
}
export async function renderCard({offer:o,date,kind,image}){
  const photo=await photoBytes(image);
  let qr;
  if(kind==='story'){
    const {default:QRCode}=await import('qrcode');
    qr=await QRCode.toBuffer(linkFor(o),{width:242,margin:4,errorCorrectionLevel:'M'});
  }
  return renderOfferPhoto({offer:o,date,kind},photo,qr);
}

