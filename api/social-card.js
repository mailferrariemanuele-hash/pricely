import {readCard} from '../lib/social.js';
import {renderCard} from '../lib/social-image.js';
export async function GET(request){
  const p=new URL(request.url).searchParams;
  const card=readCard(p.get('data'),p.get('sig'));
  if(!card)return new Response('Not found',{status:404});
  try{
    const bytes=await renderCard(card);
    return new Response(bytes,{headers:{'Content-Type':'image/jpeg','Content-Length':String(bytes.length),'Content-Disposition':'inline; filename="pricely-'+card.kind+'.jpg"','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});
  }
  catch(e){console.error('pricely social JPEG render error',card.kind,e?.name||'Error');return new Response('Foto non disponibile',{status:502,headers:{'Cache-Control':'no-store'}});}
}
