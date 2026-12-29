import {dayRome,inspectInstagram,postedOfferLink,ORIGIN} from '../lib/social.js';

// Permanent public bio link: it always leads to the exact product posted today.
// No credentials, merchant links or arbitrary redirects are exposed.
export async function GET(){
  let target=ORIGIN+'/';
  try {
    const current=await inspectInstagram(dayRome());
    target=postedOfferLink(current.post)||target;
  } catch {
    // When the job is not ready or Instagram is unavailable, keep the visitor on Pricely.
  }
  return new Response(null,{status:302,headers:{Location:target,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
