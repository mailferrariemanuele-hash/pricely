import {handleSchedule} from '@vercel/schedules';
import {collectOffers} from './offers.js';
import {dayRome} from '../lib/social.js';
import {recoverStory} from '../lib/story-recovery.js';

export const POST=handleSchedule(async ()=>{
  if(process.env.VERCEL_ENV!=='production')return;
  const now=new Date(),date=dayRome(now);
  const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hour:'2-digit',hourCycle:'h23'}).format(now));
  // Routine retry at 06:30; additional catch-up only on 30 December 2026.
  if(hour!==6&&hour!==7&&!(date==='2026-12-30'&&hour===10))return;
  await recoverStory({date,collect:collectOffers});
});
