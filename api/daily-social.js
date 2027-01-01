import {handleSchedule} from '@vercel/schedules';
import {collectOffers} from './offers.js';
import {dayRome,rankCandidates,inspectInstagram,offerForExistingPost,signCard,caption,publish} from '../lib/social.js';
import {photoBytes} from '../lib/social-image.js';
import {publishMissingStory} from '../lib/story-recovery.js';
import {runChannel} from '../lib/social-dispatch.js';
import {dailyTikTok} from '../lib/tiktok.js';

async function instagramDaily(){
  const now=new Date(),date=dayRome(now);
  // Never publish on preview deployments or manually outside the morning window.
  if(process.env.VERCEL_ENV!=='production')return;
  const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hour:'2-digit',hourCycle:'h23'}).format(now));
  if(hour!==6&&hour!==7){console.log('pricely social: outside morning window');return;}
  const catalog=await collectOffers();
  const candidates=rankCandidates(catalog,Date.now());
  console.log('pricely catalog refreshed',date,'official',catalog.offers.length,'signals',catalog.amazonSignals.length);
  const current=await inspectInstagram(date);
  if(current.post&&current.story){console.log('pricely social already present',date);return;}
  // If a first attempt published the post, never substitute a different product in the story.
  const shortlist=current.post?[offerForExistingPost(current.post,candidates)].filter(Boolean):candidates.slice(0,8);
  let picked,image;
  for(const o of shortlist){
    for(const url of [...new Set([o.image,o.imageFallback].filter(Boolean))]){
      try{await photoBytes(url);picked=o;image=url;break;}catch{/* exact image unavailable; do not substitute unrelated images */}
    }
    if(picked)break;
  }
  if(!picked){console.log('pricely social: no complete publishable offer',date);return;}
  if(!current.post){
    const recheck=await inspectInstagram(date);
    if(recheck.post){console.log('pricely another run already published',date);return;}
    const id=await publish({kind:'post',url:signCard(picked,date,'post',image),description:caption(picked,date)});
    console.log('pricely post confirmed',date,id);
  }
  if(!current.story){
    await publishMissingStory({date,picked,image});
  }
}

export const POST=handleSchedule(async metadata=>{
  if(process.env.VERCEL_ENV!=='production')return;
  const now=new Date(),date=dayRome(now);
  const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hour:'2-digit',hourCycle:'h23'}).format(now));
  if(![6,7].includes(hour)||!metadata?.scheduledAt||dayRome(metadata.scheduledAt)!==date)return;
  let daily;
  const dispatch=channel=>runChannel(channel,{collectDaily:()=>daily??=dailyTikTok(collectOffers),now});
  switch(metadata.name){
    case 'pricely-daily-social':
      // The Instagram feed remains canonical; a story failure must not
      // prevent Threads from consulting the verified feed.
      try{await instagramDaily();}finally{await Promise.all([dispatch('threads'),dispatch('telegram')]);}
      break;
    case 'pricely-daily-tiktok':
      await dispatch('tiktok');break;
    case 'pricely-daily-facebook':
      await dispatch('facebook');break;
    default:
      console.log('pricely social: unknown schedule refused');
  }
});


