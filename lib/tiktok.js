import {createHmac,timingSafeEqual} from 'node:crypto';
import {ORIGIN,dayRome,caption,linkFor,discount,rankCandidates,inspectInstagram,offerForExistingPost} from './social.js';
import {photoBytes} from './social-image.js';
export function tiktokCaption(offer,date){
  return caption(offer,date).replace('https://pricely.site\nLink in bio',linkFor(offer)+'\nScopri l’offerta su Pricely · QR nel video');
}
function mac(payload){
  const key=process.env.INSTAGRAM_ACCESS_TOKEN;
  if(!key)throw Error('Social non configurati');
  return createHmac('sha256',key).update('pricely-tiktok-v1:'+payload).digest('hex');
}
export function signVideo(offer,date,image){
  const {id,asin,title,price,oldPrice,sourceMode,category,observedAt}=offer;
  const data=Buffer.from(JSON.stringify({offer:{id,asin,title:String(title).slice(0,250),price,oldPrice,sourceMode,category,observedAt},date,image})).toString('base64url');
  return ORIGIN+'/api/tiktok-video.mp4?data='+data+'&sig='+mac(data);
}
export function readVideo(data,sig){
  if(typeof data!=='string'||data.length>6500||typeof sig!=='string'||!(/^[a-f0-9]{64}$/).test(sig))return null;
  try{
    if(!timingSafeEqual(Buffer.from(mac(data),'hex'),Buffer.from(sig,'hex')))return null;
    const d=JSON.parse(Buffer.from(data,'base64url').toString('utf8'));
    if(d.date!==dayRome()||!d.offer?.id||!d.offer?.title||!d.image||!(Number(d.offer.oldPrice)>Number(d.offer.price)&&Number(d.offer.price)>0&&discount(d.offer)>0&&discount(d.offer)<100))return null;
    return d;
  }catch{return null;}
}
export async function dailyTikTok(collect,inspect=inspectInstagram,photo=photoBytes){
  const date=dayRome();
  // Prefer the exact Instagram product when it remains valid. Otherwise use
  // the strongest CURRENT catalog offer, never copy an expired price.
  let current;
  try{current=await inspect(date);}catch{/* catalog remains usable independently */}
  const candidates=rankCandidates(await collect());
  const original=offerForExistingPost(current?.post,candidates);
  const shortlist=[...new Set([original,...candidates.slice(0,8)].filter(Boolean))];
  for(const offer of shortlist){for(const image of [...new Set([offer.image,offer.imageFallback].filter(Boolean))]){
    try{
      await photo(image);
      return {ready:true,date,offer:{id:offer.id,title:offer.title,price:offer.price,oldPrice:offer.oldPrice,discount:discount(offer)},productUrl:linkFor(offer),caption:tiktokCaption(offer,date),videoUrl:signVideo(offer,date,image)};
    }catch{/* never use a substitute photo */}
  }}
  return {date,ready:false,reason:'Nessuna offerta attuale con foto e prezzi verificabili'};
}
