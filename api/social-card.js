import {readCard} from '../lib/social.js';
import {renderCard} from '../lib/social-image.js';
export async function GET(request){
  const p=new URL(request.url).searchParams;
  const card=readCard(p.get('data'),p.get('sig'));
  if(!card)return new Response('Not found',{status:404});
  try{return new Response(await renderCard(card),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});}
  catch{return new Response('Foto non disponibile',{status:502});}
}
