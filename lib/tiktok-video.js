import sharp from 'sharp';
import QRCode from 'qrcode';
import {mkdtemp,writeFile,readFile,rm,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {money,discount,linkFor} from './social.js';
const require=createRequire(import.meta.url);
const exec=promisify(execFile);
const W=720,H=1280;
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
const txt=(x,y,size,value,color='#fff',weight=700,anchor='start')=>`<text x="${x}" y="${y}" font-family="DejaVu Sans,sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${color}">${esc(value)}</text>`;
const wrap=(str,size=29,limit=3)=>{
  const words=String(str).trim().split(/\s+/),lines=[];
  let line='';
  for(const w of words){if(line&&(line+' '+w).length>size){lines.push(line);line='';}line+=(line?' ':'')+w.slice(0,size);if(lines.length===limit)break;}
  if(line&&lines.length<limit)lines.push(line);
  if(lines.join(' ').length<str.length&&lines.length)lines[lines.length-1]=lines.at(-1).slice(0,size-1)+'…';
  return lines;
};
const base=(inner,i,date)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#18142b"/><stop offset="1" stop-color="#4f1b85"/></linearGradient><radialGradient id="glow"><stop stop-color="#9d45ff" stop-opacity=".7"/><stop offset="1" stop-color="#9d45ff" stop-opacity="0"/></radialGradient></defs><rect width="720" height="1280" fill="#17132d"/><rect width="720" height="1280" fill="url(#bg)"/><circle cx="${i===1?150:570}" cy="500" r="510" fill="url(#glow)"/><path d="M-180 960 L720 250 M-180 990 L720 280 M-180 1020 L720 310" stroke="#dcbeff" opacity=".08" stroke-width="2"/><rect x="44" y="146" width="48" height="48" rx="14" fill="#853af4"/><path d="M56 157 h14 l12 12 -14 14 -12 -12 z" fill="none" stroke="#fff" stroke-width="2.7" stroke-linejoin="round"/><circle cx="64" cy="164" r="2" fill="#fff"/>${txt(103,182,43,'pricely') }<circle cx="266" cy="176" r="7" fill="#d4ff53"/>${txt(44,225,19,date.split('-').reverse().join('.'),'#d9c6f7',500)}${inner}<rect x="44" y="1040" width="540" height="2" fill="#ceafff" opacity=".4"/>${txt(44,1073,18,'Pubblicità · link di affiliazione sul sito','#f2e7ff',500)}${txt(44,1099,17,'Prezzi e disponibilità possono variare.','#d9c6f7',500)}</svg>`;
export async function renderScenes({offer:o,date},photo){
  const prod=await sharp(photo,{limitInputPixels:30000000}).rotate().resize(484,420,{fit:'contain',background:'#fff'}).flatten({background:'#fff'}).png().toBuffer();
  const mini=await sharp(photo,{limitInputPixels:30000000}).rotate().resize(424,302,{fit:'contain',background:'#fff'}).flatten({background:'#fff'}).png().toBuffer();
  const qr=await QRCode.toBuffer(linkFor(o),{width:242,margin:4,errorCorrectionLevel:'M'});
  const percent='−'+discount(o)+'%';
  const lines=wrap(o.title,31,3);
  const title=lines.map((l,i)=>txt(44,800+i*34,29,l)).join('');
  const hook=base(`${txt(44,291,39,'BOMBA DELLA GIORNATA','#e0ccff') }<rect x="44" y="326" width="552" height="112" rx="26" fill="#d4ff53"/>${txt(320,408,87,percent,'#201135',800,'middle')}<rect x="44" y="462" width="552" height="456" rx="30" fill="#fff"/>${txt(44,980,35,'Il prezzo è crollato!','#fff',800)}`,0,date);
  const deal=base(`<rect x="44" y="254" width="552" height="474" rx="30" fill="#fff"/><rect x="400" y="274" width="177" height="62" rx="22" fill="#d4ff53"/>${txt(488,318,38,percent,'#211334',800,'middle')}${title}${txt(44,940,74,money(o.price),'#d4ff53',800)}${txt(44,987,30,'Invece di '+money(o.oldPrice),'#e9dcff',500)}`,1,date);
  const cta=base(`${txt(44,280,42,'Non perdere l’offerta!') }<rect x="44" y="311" width="552" height="335" rx="28" fill="#fff"/><rect x="400" y="329" width="177" height="62" rx="22" fill="#d4ff53"/>${txt(488,373,38,percent,'#211334',800,'middle')}${txt(44,703,46,money(o.price),'#d4ff53',800)}<rect x="44" y="738" width="248" height="248" rx="20" fill="#fff"/>${txt(314,790,28,'Apri il prodotto')}${txt(314,834,28,'su Pricely')}${txt(314,886,25,'pricely.site','#d4ff53',800)}${txt(314,930,21,'Inquadra il QR','#e4d4ff',500)}${txt(314,961,19,'Scarica anche l’app','#e4d4ff',500)}`,2,date);
  return Promise.all([
    sharp(Buffer.from(hook)).composite([{input:prod,left:78,top:480}]).png().toBuffer(),
    sharp(Buffer.from(deal)).composite([{input:prod,left:78,top:300},{input:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="177" height="62"><rect width="177" height="62" rx="22" fill="#d4ff53"/>'+txt(88,44,38,percent,'#211334',800,'middle')+'</svg>'),left:400,top:274}]).png().toBuffer(),
    sharp(Buffer.from(cta)).composite([{input:mini,left:108,top:329},{input:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="177" height="62"><rect width="177" height="62" rx="22" fill="#d4ff53"/>'+txt(88,44,38,percent,'#211334',800,'middle')+'</svg>'),left:400,top:329},{input:qr,left:47,top:741}]).png().toBuffer()
  ]);
}
export async function renderTikTokVideo(data,photo){
  const dir=await mkdtemp(join(tmpdir(),'pricely-video-'));
  try{
    const scenes=await renderScenes(data,photo);
    const files=scenes.map((_,i)=>join(dir,i+'.png'));
    await Promise.all(files.map((file,i)=>writeFile(file,scenes[i])));
    const audio=fileURLToPath(new URL('./assets/tiktok-music.mp3',import.meta.url));
    const binary=join(dirname(require.resolve('@ffmpeg-installer/linux-x64/package.json')),'ffmpeg');
    // Package includes an executable ffmpeg. Never invoke a shell or use network input.
    const dest=join(dir,'video.mp4');
    const durations=[2.5,4.5,5];
    const args=['-hide_banner','-loglevel','error','-y'];
    files.forEach((f,i)=>args.push('-loop','1','-framerate','30','-t',String(durations[i]),'-i',f));
    args.push('-i',audio,'-filter_complex_threads','1','-filter_complex',durations.map((d,i)=>`[${i}:v]scale=720:1280,setsar=1,format=yuv420p,fade=in:st=0:d=0.13[v${i}]`).join(';')+';[v0][v1][v2]concat=n=3:v=1:a=0[v]','-map','[v]','-map','3:a','-c:v','libx264','-preset','veryfast','-threads','2','-b:v','1150k','-maxrate','1600k','-bufsize','2M','-c:a','aac','-b:a','96k','-af','afade=t=out:st=11.6:d=0.4','-t','12','-movflags','+faststart',dest);
    try{await exec(binary,args,{timeout:42000,maxBuffer:500000});}catch(e){if(e.code==='EACCES'){await chmod(binary,0o755);await exec(binary,args,{timeout:42000,maxBuffer:500000});}else throw e;}
    const bytes=await readFile(dest);
    if(bytes.length>4_300_000||bytes.length<20000)throw Error('Dimensione video non valida');
    return bytes;
  }finally{await rm(dir,{recursive:true,force:true});}
}
