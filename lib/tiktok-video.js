import sharp from 'sharp';
import {mkdtemp,writeFile,readFile,rm,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const require=createRequire(import.meta.url);
const exec=promisify(execFile);

// The video contains only the authentic product photograph, without any graphic,
// QR, text or fake buttons. Keep the whole product visible in the vertical frame.
export async function renderProductFrame(photo){
  return sharp(photo,{limitInputPixels:30000000}).rotate().resize(720,1280,{fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).png().toBuffer();
}
export async function renderTikTokVideo(data,photo){
  const dir=await mkdtemp(join(tmpdir(),'pricely-video-'));
  try{
    const frame=join(dir,'product.png');
    await writeFile(frame,await renderProductFrame(photo));
    const audio=fileURLToPath(new URL('./assets/tiktok-music.mp3',import.meta.url));
    const binary=join(dirname(require.resolve('@ffmpeg-installer/linux-x64/package.json')),'ffmpeg');
    const dest=join(dir,'video.mp4');
    const args=['-hide_banner','-loglevel','error','-y','-loop','1','-framerate','30','-i',frame,'-i',audio,'-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-threads','2','-pix_fmt','yuv420p','-b:v','1150k','-maxrate','1600k','-bufsize','2M','-c:a','aac','-b:a','96k','-af','afade=t=out:st=11.6:d=0.4','-t','12','-movflags','+faststart',dest];
    try{await exec(binary,args,{timeout:42000,maxBuffer:500000});}catch(e){if(e.code==='EACCES'){await chmod(binary,0o755);await exec(binary,args,{timeout:42000,maxBuffer:500000});}else throw e;}
    const bytes=await readFile(dest);
    if(bytes.length>4_300_000||bytes.length<20000)throw Error('Dimensione video non valida');
    return bytes;
  }finally{await rm(dir,{recursive:true,force:true});}
}
