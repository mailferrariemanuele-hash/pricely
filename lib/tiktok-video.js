import sharp from 'sharp';
import {mkdtemp,writeFile,readFile,rm,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {money,discount} from './social.js';
import glyphFonts from './tiktok-glyphs.js';
const require=createRequire(import.meta.url);
const exec=promisify(execFile);
// Convert every character into a vector outline, not an SVG text node.
 // Serverless machines can have no fonts installed at all. The outlines render identically.
const txt=(x,y,n,s,color='#211333',weight=700,anchor='start')=>{
  const font=weight>=700?glyphFonts.bold:glyphFonts.regular;
  const scale=n/font.units;
  const glyphs=Array.from(String(s??''),c=>{
    const g=font.glyphs[c];
    if(!g)throw Error('Unsupported video glyph: '+c);
    return g;
  });
  const units=glyphs.reduce((sum,g)=>sum+g[0],0);
  const left=anchor==='middle'?x-units*scale/2:anchor==='end'?x-units*scale:x;
  let offset=0;
  const paths=glyphs.map(([width,path])=>{
    const result=path?'<path transform="translate('+offset+' 0)" d="'+path+'"/>':'';
    offset+=width;return result;
  }).join('');
  return '<g fill="'+color+'" transform="translate('+left+' '+y+') scale('+scale+' '+(-scale)+')">'+paths+'</g>';
};
const svg=(body,w=720,h=1280)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
function priceSize(value,desired=72){return Math.min(desired,Math.floor(489/(Math.max(1,value.length)*.64)));}

// Original photograph only: no reconstruction, QR code, fake button, or crop.
export async function renderProductFrame(photo){
  const product=await sharp(photo,{limitInputPixels:30000000}).rotate().resize(580,565,{fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).png().toBuffer();
  const base=svg('<rect width="720" height="1280" fill="#ffffff"/>'
    +txt(48,137,35,'https://pricely.site','#7635e6',800)
    +'<rect x="36" y="730" width="590" height="310" rx="34" fill="#1e1338"/>');
  return sharp(base).composite([{input:product,left:35,top:157}]).png().toBuffer();
}
export async function renderLayers({offer:o},photo){
  const base=await renderProductFrame(photo);
  const old=money(o.oldPrice),now=money(o.price),saving=money(Number(o.oldPrice)-Number(o.price));
  const pct='−'+discount(o)+'%';
  // The separate, transparent layers arrive on the beat, then stay visible.
  const badge=await sharp(svg('<rect x="0" y="0" width="235" height="93" rx="28" fill="#d4ff53"/>'+txt(117.5,65,57,pct,'#211333',800,'middle'),235,93)).png().toBuffer();
  const price=await sharp(svg(
    txt(18,30,20,'PREZZO ORIGINALE','#d7c6f4',700)
    +txt(18,74,35,old,'#e3d9f5',500)
    +`<line x1="13" y1="62" x2="${Math.min(500,18+old.length*19)}" y2="62" stroke="#dac8f7" stroke-width="3"/>`
    +txt(18,113,21,'PREZZO SCONTATO','#dfccff',700)
    +txt(18,188,priceSize(now,70),now,'#ffffff',800)
    ,530,198)).png().toBuffer();
  const savings=await sharp(svg('<rect width="530" height="63" rx="18" fill="#d4ff53"/>'+txt(265,41,Math.min(33,Math.floor(500/((saving.length+10)*.64))),'Risparmio '+saving,'#201135',800,'middle'),530,63)).png().toBuffer();
  const disclosure=await sharp(svg(txt(0,20,17,o.sourceMode==='telegram-signal'?'Prezzo segnalato · da verificare':'Prezzi e disponibilità possono variare.','#4c405c',500)+txt(0,45,16,'Pubblicità · link di affiliazione sul sito','#4c405c',500),580,55)).png().toBuffer();
  return {base,badge,price,savings,disclosure};
}
export async function renderTikTokVideo(data,photo){
  const dir=await mkdtemp(join(tmpdir(),'pricely-video-'));
  try{
    const layers=await renderLayers(data,photo);
    const files=Object.keys(layers).map(k=>join(dir,k+'.png'));
    await Promise.all(Object.values(layers).map((b,i)=>writeFile(files[i],b)));
    const audio=fileURLToPath(new URL('./assets/tiktok-music.mp3',import.meta.url));
    const binary=join(dirname(require.resolve('@ffmpeg-installer/linux-x64/package.json')),'ffmpeg');
    const dest=join(dir,'video.mp4');
    const args=['-hide_banner','-loglevel','error','-y'];
    files.forEach(f=>args.push('-loop','1','-framerate','30','-t','12','-i',f));
    args.push('-i',audio,'-filter_complex_threads','1','-filter_complex',
      "[0:v]format=yuv420p[base];[1:v]format=rgba,fade=t=in:st=0.15:d=0.25:alpha=1[b];[2:v]format=rgba,fade=t=in:st=0.8:d=0.32:alpha=1[p];[3:v]format=rgba,fade=t=in:st=1.65:d=0.32:alpha=1[s];[base][b]overlay=x=44:y='if(lt(t,0.4),165-35*(1-t/0.4),165)'[v0];[v0][p]overlay=x=48:y='if(lt(t,1.12),750+26*(1-t/1.12),750)'[v1];[v1][s]overlay=x=66:y='if(lt(t,1.97),965+25*(1-t/1.97),965)'[v2];[v2][4:v]overlay=44:1048,format=yuv420p[v]",
      '-map','[v]','-map','5:a','-c:v','libx264','-preset','veryfast','-threads','2','-pix_fmt','yuv420p','-b:v','1150k','-maxrate','1600k','-bufsize','2M','-c:a','aac','-b:a','96k','-af','afade=t=out:st=11.6:d=0.4','-t','12','-movflags','+faststart',dest);
    try{await exec(binary,args,{timeout:42000,maxBuffer:500000});}catch(e){if(e.code==='EACCES'){await chmod(binary,0o755);await exec(binary,args,{timeout:42000,maxBuffer:500000});}else throw e;}
    const bytes=await readFile(dest);
    if(bytes.length>4_300_000||bytes.length<20000)throw Error('Dimensione video non valida');
    return bytes;
  }finally{await rm(dir,{recursive:true,force:true});}
}
