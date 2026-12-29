import {dayRome,inspectInstagram,postedOfferLink,offerForExistingPost,rankCandidates,linkFor,ORIGIN} from '../lib/social.js';
import {collectOffers} from './offers.js';

// Permanent public bio link: it always leads to the exact product posted today.
// No credentials, merchant links or arbitrary redirects are exposed.
export async function GET(){
  let target=ORIGIN+'/';
  try {
    const current=await inspectInstagram(dayRome());
    const direct=postedOfferLink(current.post);
    if(direct)target=direct;
    else if(current.post){
      const candidates=rankCandidates(await collectOffers(),Date.now());
      const item=offerForExistingPost(current.post,candidates);
      if(item)target=linkFor(item);
    }
  } catch {
    // When the job is not ready or Instagram is unavailable, keep the visitor on Pricely.
  }
  return new Response(null,{status:302,headers:{Location:target,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
