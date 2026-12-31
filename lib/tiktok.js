import {createHmac,timingSafeEqual} from 'node:crypto';
import {ORIGIN,dayRome,money,hashTags,linkFor,discount,rankCandidates,inspectInstagram,offerForExistingPost,signCard} from './social.js';
import {photoBytes} from './social-image.js';
export function tiktokCaption(offer,date){
  const stamp=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit'}).format(new Date(offer.observedAt));
  const title=String(offer.title).replace(/https?:\/\/\S+|\b(?:www\.)?amazon\.it\b/gi,'').trim();
  return [linkFor(offer),'','💥 BOMBA DELLA GIORNATA · '+date,'',title,'','Prezzo originale: '+money(offer.oldPrice),'Sconto: -'+discount(offer)+'%','Prezzo scontato: '+money(offer.price),'💰 Risparmio: '+money(Number(offer.oldPrice)-Number(offer.price)),'', (offer.sourceMode==='telegram-signal'?'Rilevato da segnalazione: ':'Rilevato: ')+stamp+'. Prezzi e disponibilità possono variare.','','Pubblicità · link di affiliazione sul sito.',hashTags(offer)].join('\n');
}
function mac(payload){
  const key=process.env.INSTAGRAM_ACCESS_TOKEN;
  if(!key)throw Error('Social non configurati');
  return createHmac('sha256',key).update('pricely-tiktok-v1:'+payload).digest('hex');
}
export function signVideo(offer,date,image){
  const {id,asin,title,price,oldPrice,sourceMode,category,observedAt}=offer;
  const data=Buffer.from(JSON.stringify({offer:{id,asin,title:String(title).slice(0,250),price,oldPrice,sourceMode,category,observedAt},date,image})).toString('base64url');
  return ORIGIN+'/api/tiktok-video.mp4?v=price-outlines-4&data='+data+'&sig='+mac(data);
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
  // Instagram is the canonical daily selection for ALL social networks.
  // Never pick a replacement after the feed post, even when the catalog changes.
  let current;
  try{current=await inspect(date);}catch{return {date,ready:false,matchesInstagram:false,reason:'Instagram non verificabile'};}
  if(!current?.post)return {date,ready:false,matchesInstagram:false,reason:'Post Instagram odierno non ancora verificabile'};
  const candidates=rankCandidates(await collect()).filter(o=>{
    const title=String(o.title).trim();
    const normalized=title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    const generic=new Set('offerta offerte prezzo prezzi errore probabile possibile super sconto sconti bomba affare correte corri occasione occasioni solo oggi amazon primo minimo storico coupon ora pazzesco pazzesca imperdibile del giorno lampo top di fortissimo segnalato sceso scesa assurdo'.split(' '));
    return title.length>=14 && normalized.split(' ').some(w=>w.length>=3&&!generic.has(w)&&!/^\d+$/.test(w))
      && !/^(?:probabile|possibile) errore\b/i.test(normalized);
  });
  const original=offerForExistingPost(current?.post,candidates);
  if(!original)return {date,ready:false,matchesInstagram:false,reason:'Offerta Instagram non più presente o non univoca nel catalogo corrente'};
  const shortlist=[original];
  for(const offer of shortlist){for(const image of [...new Set([offer.image,offer.imageFallback].filter(Boolean))]){
    try{
      await photo(image);
      return {ready:true,date,offer:{id:offer.id,asin:offer.asin,title:offer.title,price:offer.price,oldPrice:offer.oldPrice,discount:discount(offer),merchant:offer.merchant,sourceMode:offer.sourceMode,category:offer.category,observedAt:offer.observedAt},postUrl:current.post.permalink||null,productUrl:linkFor(offer),caption:tiktokCaption(offer,date),mediaType:'image/jpeg',imageUrl:signCard(offer,date,'tiktok',image),feedImageUrl:signCard(offer,date,'post',image),storyImageUrl:signCard(offer,date,'story',image),matchesInstagram:true};
    }catch{/* never use a substitute photo */}
  }}
  return {date,ready:false,matchesInstagram:true,reason:'Foto esatta dell’offerta Instagram non disponibile'};
}

