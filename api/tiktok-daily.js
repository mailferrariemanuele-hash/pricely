import {collectOffers} from './offers.js';
import {dailyTikTok} from '../lib/tiktok.js';
export async function GET(){
  try{
    const result=await dailyTikTok(collectOffers);
    return Response.json(result,{headers:{'Cache-Control':result.ready?'public, s-maxage=900, stale-while-revalidate=120':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch{return Response.json({ready:false,reason:'Offerta quotidiana non verificabile'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
