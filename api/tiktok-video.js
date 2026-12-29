import {readVideo} from '../lib/tiktok.js';
import {photoBytes} from '../lib/social-image.js';
import {renderTikTokVideo} from '../lib/tiktok-video.js';
export async function GET(request){
  const u=new URL(request.url);
  const d=readVideo(u.searchParams.get('data'),u.searchParams.get('sig'));
  if(!d)return new Response('Video assente o scaduto',{status:404});
  try{
    const bytes=await renderTikTokVideo(d,await photoBytes(d.image));
    return new Response(bytes,{headers:{'Content-Type':'video/mp4','Content-Length':String(bytes.length),'Content-Disposition':'inline; filename="pricely-'+d.date+'.mp4"','Cache-Control':'public, max-age=900, s-maxage=3600','X-Content-Type-Options':'nosniff'}});
  }catch(e){console.error('pricely video render failed',e.message?.slice(0,100));return new Response('Video temporaneamente non disponibile',{status:503,headers:{'Cache-Control':'no-store'}});}
}
