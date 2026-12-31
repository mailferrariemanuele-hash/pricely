import {createHmac,timingSafeEqual} from 'node:crypto';

export const ORIGIN='https://www.pricely.site';
export const PROFILE='17841413241996832';
const tags={
  'Elettronica':'#Elettronica #TechDeals','Casa e cucina':'#CasaECucina #Casa',
  'Casa e detersivi':'#CasaEDetersivi #PuliziaCasa #Risparmio',
  Informatica:'#Informatica #TechDeals',Moda:'#Moda #Shopping',
  'Bellezza e cura persona':'#Bellezza #CuraPersona',
  'Sport e tempo libero':'#Sport #TempoLibero','Giochi e giocattoli':'#Giochi #Giocattoli',
  'Auto e moto':'#AutoEMoto #Accessori'
};
export const dayRome=(date=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export const money=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(n);
export const hashTags=o=>'#Pricely #Offerte #Sconti '+(tags[o.category]||'#Risparmio');
export const discount=o=>Math.round((1-Number(o.price)/Number(o.oldPrice))*100);
export function linkFor(o){
  const u=new URL(ORIGIN);
  u.searchParams.set('offer',String(o.asin||o.id));
  return u.href;
}
export function rankCandidates(catalog,now=Date.now()){
  const official=catalog.offers||[], asins=new Set(official.map(o=>o.asin).filter(Boolean));
  return [...official,...(catalog.amazonSignals||[]).filter(o=>!asins.has(o.asin))]
    .filter(o=>o&&o.title&&o.id&&o.image&&o.merchantUrl&&Number(o.price)>0&&Number(o.oldPrice)>Number(o.price)
      &&discount(o)>0&&discount(o)<100&&!o.conditional
      &&['amazon','awin','telegram-signal'].includes(o.sourceMode)
      &&Number.isFinite(Date.parse(o.observedAt))&&Date.parse(o.observedAt)<=now+60000&&now-Date.parse(o.observedAt)<=24*3600000
      &&!/(?:adult toys|sex toy|pornograf|tabacco|sigarett|pistola|munizion|farmaco|medicinale|integrator|cannab)/i.test(o.title))
    .sort((a,b)=>discount(b)-discount(a)||(b.oldPrice-b.price)-(a.oldPrice-a.price)||String(a.id).localeCompare(String(b.id)));
}
// Keep one URL only; store names, source links and reference-price labels must not
// introduce a second destination or obscure the offer.
export function caption(o,date){
  const reported=o.sourceMode==='telegram-signal';
  const observed=new Date(o.observedAt);
  const stamp=Number.isFinite(observed.getTime())?new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit'}).format(observed):date;
  const title=String(o.title).replace(/https?:\/\/\S+|\b(?:www\.)?amazon\.it\b/gi,'').replace(/\s+/g,' ').trim();
  return '💥 BOMBA DELLA GIORNATA · '+date+'\n\n'+title+'\n'+money(o.price)+' invece di '+money(o.oldPrice)+' · -'+discount(o)+'%\n'+(reported?'Rilevato da segnalazione: ':'Rilevato: ')+stamp+'. Prezzi e disponibilità possono variare.\n\nhttps://pricely.site\nLink in bio\nPubblicità · link di affiliazione sul sito.\n'+hashTags(o);
}
const MAC_KEY=()=>process.env.INSTAGRAM_ACCESS_TOKEN||'';
function mac(payload){const key=MAC_KEY();if(!key)throw new Error('Instagram non configurato');return createHmac('sha256',key).update('pricely-social-card-v1:'+payload).digest('hex');}
export function signCard(o,date,kind,image){
  const data={offer:{id:o.id,asin:o.asin,title:String(o.title).slice(0,250),merchant:o.merchant,price:Number(o.price),oldPrice:Number(o.oldPrice),sourceMode:o.sourceMode,referenceLabel:o.referenceLabel,category:o.category,observedAt:o.observedAt},date,kind,image};
  const payload=Buffer.from(JSON.stringify(data)).toString('base64url');
  return ORIGIN+(kind==='post'?'/api/social-card?v=static-offer-1&data=':'/api/social-card.jpg?v=static-offer-1&data=')+payload+'&sig='+mac(payload);
}
export function readCard(payload,signature){
  if(typeof payload!=='string'||payload.length>6000||typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature))return null;
  try{
    if(!timingSafeEqual(Buffer.from(signature,'hex'),Buffer.from(mac(payload),'hex')))return null;
    const d=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));
    if(!['post','story','tiktok'].includes(d.kind)||d.date!==dayRome()||!d.offer?.id||!d.image)return null;
    return d;
  }catch{return null;}
}
export async function graph(path,params={},method='GET',fetcher=fetch){
  const token=MAC_KEY(), id=process.env.INSTAGRAM_USER_ID;
  if(!token||id!==PROFILE)throw new Error('Configurazione Instagram assente o profilo diverso da Pricely');
  const base='https://graph.facebook.com/'+(process.env.INSTAGRAM_GRAPH_VERSION||'v27.0')+'/';
  const u=new URL(path,base);
  const values=new URLSearchParams(params);
  const options={method,headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)};
  if(method==='GET')u.search=values.toString();
  else{options.headers['Content-Type']='application/x-www-form-urlencoded';options.body=values.toString();}
  const r=await fetcher(u,options);
  const data=await r.json().catch(()=>({}));
  if(!r.ok||data.error){const code=data.error?.code;throw Error('Meta '+r.status+(Number.isInteger(code)?' (codice '+code+')':''));}
  return data;
}
export async function inspectInstagram(date=dayRome(),call=graph){
  const [profile,media,stories]=await Promise.all([
    call(PROFILE,{fields:'id,username'}),
    call(PROFILE+'/media',{fields:'id,caption,timestamp,permalink',limit:'25'}),
    call(PROFILE+'/stories',{fields:'id,timestamp',limit:'25'})
  ]);
  if(profile.id!==PROFILE||profile.username?.toLowerCase()!=='pricely.site')throw Error('Account Instagram non corrispondente a Pricely');
  if(!Array.isArray(media.data)||!Array.isArray(stories.data))throw Error('Impossibile verificare le pubblicazioni Instagram');
  return {date,username:profile.username,
    post:media.data.find(m=>m.caption?.startsWith('💥 BOMBA DELLA GIORNATA · '+date))||null,
    story:stories.data.find(m=>m.timestamp&&dayRome(new Date(m.timestamp))===date)||null};
}
// Read old and new direct links safely, never redirect to a merchant or arbitrary URL.
export function postedOfferLink(post){
  const match=post?.caption?.match(/https:\/\/(?:www\.)?pricely\.site\/\?[^\s]+/i);
  if(!match)return null;
  try {
    const source=new URL(match[0]);
    if(source.protocol!=='https:'||!['pricely.site','www.pricely.site'].includes(source.hostname)||source.pathname!=='/')return null;
    const id=source.searchParams.get('offer');
    if(!id||id.length>180)return null;
    return linkFor({id});
  }catch{return null;}
}
export function offerForExistingPost(post,candidates){
  const link=postedOfferLink(post);
  if(link){
    const id=new URL(link).searchParams.get('offer');
    const matches=candidates.filter(o=>String(o.asin||o.id)===id);
    if(matches.length!==1)return null;
    // Historical direct links may identify the item but never authorize a changed price.
    const offer=matches[0];
    const details=String(post.caption||'').replace(/\s+/g,' ');
    if(!details.includes(money(offer.price).replace(/\s+/g,' '))||!details.includes(money(offer.oldPrice).replace(/\s+/g,' '))||!details.includes('-'+discount(offer)+'%'))return null;
    return offer;
  }
  // With the homepage-only caption, recover the original item from its exact
  // title, prices, discount and observation date. Refuse ambiguous matches.
  const source=String(post?.caption||'');
  const date=source.match(/^💥 BOMBA DELLA GIORNATA · (\d{4}-\d{2}-\d{2})/)?.[1];
  if(!date||!source.includes('https://pricely.site'))return null;
  const details=value=>String(value).split('\n').map(l=>l.trim().replace(/\s+/g,' ')).filter(Boolean).slice(0,4).map((l,i)=>i===3?l.replace(/^(Rilevato(?: da segnalazione)?: \d{2}\/\d{2}),?\s+\d{2}:\d{2}(?::\d{2})?(?=\.)/,'$1'):l).join('\n');
  const matches=candidates.filter(o=>details(caption(o,date))===details(source));
  return matches.length===1?matches[0]:null;
}
export async function publish({kind,url,description,call=graph,sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
  const c=await call(PROFILE+'/media',kind==='story'?{image_url:url,media_type:'STORIES'}:{image_url:url,caption:description},'POST');
  if(!c.id)throw Error('Meta non ha restituito il container');
  // Never publish until Meta has fetched and processed the exact picture.
  for(let i=0;i<6;i++){
    const status=await call(c.id,{fields:'status_code'});
    if(status.status_code==='FINISHED'){
      const published=await call(PROFILE+'/media_publish',{creation_id:c.id},'POST');
      if(!published.id)throw Error('Ricevuta pubblicazione assente; verificare prima di ripetere');
      return published.id;
    }
    if(['ERROR','EXPIRED','PUBLISHED'].includes(status.status_code))throw Error('Container Meta: '+status.status_code);
    if(i<5)await sleep(7000);
  }
  throw Error('Container Meta non pronto; nessuna pubblicazione confermata');
}

