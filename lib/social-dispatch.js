import {dayRome, money, hashTags, linkFor, discount, readCard, ORIGIN} from './social.js';

const FACEBOOK_ID='1601394219712810';
const THREADS_ID='29631228783206084';
const THREADS_USER='ferrari.emanuele.1981';
const METRICOOL_USER='5834549', METRICOOL_BRAND='7496908', TIKTOK_USER='pricely.offerte';
const TELEGRAM_ID='-1005888969504';
const TELEGRAM_LINK_ID='5888969504';
const channels=['threads','tiktok','facebook','telegram'];
const ttl=3*24*60*60;
const fail=message=>{throw new Error(message);};
const idOk=id=>typeof id==='string'&&/^\d+(?:_\d+)?$/.test(id);
const sameDay=(value,date)=>{try{return dayRome(new Date(value))===date;}catch{return false;}};
const isDaily=(text,payload)=>{const s=String(text||'');return /bomba della giornata/i.test(s)||s.includes(payload.productUrl);};
const rowKey=(channel,date)=>'pricely:social:v1:'+date+':'+channel;
const readJson=async(response,label)=>{
  const body=await response.json().catch(()=>null);
  if(!response.ok||!body||body.error)fail(label+' HTTP '+response.status);
  return body;
};
function graphClient(base,token,fetcher){
  if(!token)fail('Credenziale Meta mancante');
  return async(path,params={},method='GET')=>{
    const url=new URL(path,base);
    const options={method,headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(18000)};
    if(method==='GET')url.search=new URLSearchParams(params).toString();
    else{options.headers['Content-Type']='application/x-www-form-urlencoded';options.body=new URLSearchParams(params).toString();}
    return readJson(await fetcher(url,options),'Meta');
  };
}
async function graphRows(call,path,fields,date){
  // The target feeds contain very few posts. Still paginate and fail closed
  // if the entire current-day segment cannot be checked.
  let after;const rows=[];
  for(let i=0;i<5;i++){
    const r=await call(path,{fields,limit:'50',...(after?{after}:{})});
    if(!Array.isArray(r.data))fail('Cronologia Meta non verificabile');
    rows.push(...r.data);
    if(!r.paging?.next)return rows;
    if(r.data.some(p=>{const t=p.timestamp||p.created_time;return t&&!sameDay(t,date)&&Date.parse(t)<Date.now()-26*3600000;}))return rows;
    after=r.paging?.cursors?.after;
    if(!after)fail('Paginazione Meta non verificabile');
  }
  fail('Cronologia Meta incompleta');
}

function clean(s){return String(s||'').replace(/https?:\/\/\S+|\b(?:www\.)?[\w-]+(?:\.[\w-]+)+\b/gi,m=>/amazon\.it/i.test(m)?'Amazon':'').replace(/\s+/g,' ').trim();}
function stamp(offer){const d=new Date(offer.observedAt);if(!Number.isFinite(d.getTime()))fail('Data rilevazione non valida');return dayRome(d);}
function moneyLine(o){return money(o.price)+' invece di '+money(o.oldPrice)+' · -'+discount(o)+'% · risparmi '+money(o.oldPrice-o.price);}
function merchant(o){
  if(['amazon','telegram-signal'].includes(o.sourceMode))return 'Amazon';
  const name=clean(o.merchant);
  if(!name||o.sourceMode!=='awin')fail('Negozio non verificabile');
  return name;
}
export function channelCaption(channel,p){
  const o=p.offer;
  let title=clean(o.title);
  if(!title)fail('Titolo mancante');
  if(channel==='telegram'){
    const c=[p.productUrl,'','💥 BOMBA DELLA GIORNATA · '+p.date,title.slice(0,250),'',
      'Prezzo originale: '+money(o.oldPrice),'Sconto: -'+discount(o)+'%','Prezzo scontato: '+money(o.price),
      '💰 Risparmio: '+money(o.oldPrice-o.price),'Negozio: '+merchant(o),
      'Rilevato il '+stamp(o)+'. Prezzo e disponibilità possono variare.',
      'Pubblicità · link di affiliazione sul sito.',hashTags(o)].join('\n');
    if(c.length>1024)fail('Didascalia Telegram troppo lunga');
    return c;
  }
  if(channel==='facebook')return [p.productUrl,'','💥 Bomba della giornata Pricely · '+p.date,title,moneyLine(o),'Rilevato il '+stamp(o)+'. Prezzo e disponibilità possono variare.','Pubblicità · link di affiliazione sul sito.',hashTags(o)].join('\n');
  if(channel==='tiktok')return [p.productUrl,'','💥 Bomba della giornata · '+p.date,title,moneyLine(o),'Rilevato il '+stamp(o)+'. Prezzo e disponibilità possono variare.','Pubblicità · link di affiliazione sul sito.',hashTags(o)].join('\n').slice(0,2000);
  const beginning='💥 BOMBA DELLA GIORNATA · '+p.date+'\n';
  const ending='\n'+moneyLine(o)+'\nNegozio: '+merchant(o)+'\nRilevato: '+stamp(o)+'. Prezzi e disponibilità variabili.\nPubblicità · link di affiliazione.\n'+p.productUrl+'\n'+hashTags(o);
  const available=500-beginning.length-ending.length;
  if(available<15)fail('Didascalia Threads troppo lunga');
  if(title.length>available)title=title.slice(0,available-1).trimEnd()+'…';
  return beginning+title+ending;
}

function validOffer(p,date){
  if(!p?.ready||p.matchesInstagram!==true||p.date!==date||!p.offer?.id||!p.offer?.title||p.mediaType!=='image/jpeg'||!p.postUrl)return false;
  const o=p.offer;
  if(!Number.isFinite(Number(o.price))||!Number.isFinite(Number(o.oldPrice))||!(Number(o.price)>0&&Number(o.oldPrice)>Number(o.price))||discount(o)!==Number(o.discount)||discount(o)<=0||discount(o)>=100)return false;
  if(!Number.isFinite(Date.parse(o.observedAt))||Date.now()-Date.parse(o.observedAt)>24*3600000||Date.parse(o.observedAt)>Date.now()+60000)return false;
  if(!['amazon','awin','telegram-signal'].includes(o.sourceMode))return false;
  try{
    if(p.productUrl!==linkFor(o))return false;
    const instagram=new URL(p.postUrl), feed=new URL(p.feedImageUrl), tiktok=new URL(p.imageUrl);
    return instagram.origin==='https://www.instagram.com'&&instagram.pathname.startsWith('/p/')&&[[feed,'post'],[tiktok,'tiktok']].every(([u,kind])=>{
      if(u.origin!==ORIGIN||!['/api/social-card','/api/social-card.jpg'].includes(u.pathname))return false;
      const card=readCard(u.searchParams.get('data'),u.searchParams.get('sig'));
      return card?.kind===kind&&card.date===date&&card.offer.id===o.id&&card.offer.title===String(o.title).slice(0,250)&&card.offer.price===Number(o.price)&&card.offer.oldPrice===Number(o.oldPrice)&&card.offer.observedAt===o.observedAt;
    });
  }catch{return false;}
}
export async function assertJpeg(url,fetcher=fetch){
  const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(25000),headers:{Accept:'image/jpeg'}});
  if(!response.ok||!response.headers.get('content-type')?.startsWith('image/jpeg')||!response.body)fail('JPEG non disponibile');
  const reader=response.body.getReader();let total=0,first=[],chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;for(const byte of value.subarray(0,Math.max(0,3-first.length)))first.push(byte);total+=value.length;if(total>8*1024*1024)fail('JPEG troppo grande');chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  if(total<10000||first[0]!==255||first[1]!==216||first[2]!==255)fail('JPEG non valido');
  return Buffer.concat(chunks,total);
}
// Marketplace-created Upstash databases may expose legacy KV_REST_* names.
// Never mix a URL and token from different credential pairs.
function redisCredentials(env){
  if(env.UPSTASH_REDIS_REST_URL&&env.UPSTASH_REDIS_REST_TOKEN)return {raw:env.UPSTASH_REDIS_REST_URL,token:env.UPSTASH_REDIS_REST_TOKEN};
  if(env.KV_REST_API_URL&&env.KV_REST_API_TOKEN)return {raw:env.KV_REST_API_URL,token:env.KV_REST_API_TOKEN};
  return null;
}
function redisClient(env,fetcher){
  const {raw,token}=redisCredentials(env)||{};
  if(!raw||!token)fail('Registro durevole non configurato');
  const u=new URL(raw);
  if(u.protocol!=='https:'||!u.hostname.endsWith('.upstash.io')||u.username||u.password||u.search||u.hash)fail('Registro durevole non autorizzato');
  return async(...command)=>{
    const data=await readJson(await fetcher(u,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),redirect:'error',signal:AbortSignal.timeout(10000)}),'Registro');
    if(!Object.hasOwn(data,'result'))fail('Risposta registro non valida');
    return data.result;
  };
}
export function configuration(env=process.env){
  const journal=!!redisCredentials(env);
  const credentials={threads:!!env.THREADS_ACCESS_TOKEN,facebook:!!env.FACEBOOK_PAGE_ACCESS_TOKEN,tiktok:!!env.METRICOOL_API_TOKEN,telegram:telegramConfigured(env)};
  return Object.fromEntries(channels.map(channel=>[channel,{enabled:env['PRICELY_SERVER_'+channel.toUpperCase()]==='1',credential:credentials[channel],journal}]));
}

function telegramConfigured(env){
  return /^\d+:[A-Za-z0-9_-]+$/.test(env.TELEGRAM_BOT_TOKEN||'')&&
    env.TELEGRAM_CHAT_ID===TELEGRAM_ID&&/^[A-Za-z0-9_]{5,32}$/.test(env.TELEGRAM_BOT_USERNAME||'');
}
// A new broadcast channel has no competing publisher. Telegram Bot API does
// not expose channel history; rely on the same atomic daily journal and never
// retry a possibly completed send. All requests are scoped to this channel.
function telegramProvider(env,fetcher){
  if(!telegramConfigured(env))fail('Credenziale Telegram mancante');
  const call=async(method,body)=>{
    const form=body instanceof FormData;
    const options={method:'POST',redirect:'error',signal:AbortSignal.timeout(25000),body:form?body:JSON.stringify(body||{})};
    if(!form)options.headers={'Content-Type':'application/json'};
    const r=await fetcher('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/'+method,options);
    const j=await r.json().catch(()=>null);
    if(!r.ok||j?.ok!==true||!j.result)fail('Telegram non confermato');
    return j.result;
  };
  return {
    async inspect(){
      const bot=await call('getMe');
      if(!bot.is_bot||!Number.isSafeInteger(bot.id)||bot.username?.toLowerCase()!==env.TELEGRAM_BOT_USERNAME.toLowerCase())fail('Bot non autorizzato');
      const [chat,member]=await Promise.all([call('getChat',{chat_id:TELEGRAM_ID}),call('getChatMember',{chat_id:TELEGRAM_ID,user_id:bot.id})]);
      if(String(chat.id)!==TELEGRAM_ID||chat.type!=='channel'||chat.linked_chat_id||member.status!=='administrator'||member.can_post_messages!==true||member.user?.id!==bot.id)fail('Canale o permessi non verificati');
      return {id:TELEGRAM_ID,post:null};
    },
    async submit(p,profile,text,bytes){
      if(profile.id!==TELEGRAM_ID||!bytes?.length)fail('Destinazione o foto non valida');
      const form=new FormData();
      form.set('chat_id',TELEGRAM_ID);
      form.set('photo',new Blob([bytes],{type:'image/jpeg'}),'pricely.jpg');
      form.set('caption',text);
      form.set('reply_markup',JSON.stringify({inline_keyboard:[[{text:'🛍 Scopri l’offerta su Pricely',url:p.productUrl}]]}));
      const result=await call('sendPhoto',form);
      if(String(result.chat?.id)!==TELEGRAM_ID||!Number.isSafeInteger(result.message_id)||result.message_id<=0||!result.photo?.length)fail('Ricevuta Telegram non valida');
      return {status:'published',permalink:'https://t.me/c/'+TELEGRAM_LINK_ID+'/'+result.message_id};
    }
  };
}

function metaProvider(channel,env,fetcher){
  if(channel==='threads'){
    const call=graphClient('https://graph.threads.net/v1.0/',env.THREADS_ACCESS_TOKEN,fetcher);
    return {
      async inspect(p){
        const me=await call('me',{fields:'id,username'});
        // User IDs can be app scoped. The globally unique authorized username must match;
        // the pinned ID is additionally required unless explicitly configured for the new app.
        if(me.username?.toLowerCase()!==THREADS_USER||me.id!==(env.THREADS_USER_ID||THREADS_ID))fail('Account Threads non autorizzato');
        const rows=await graphRows(call,me.id+'/threads','id,text,timestamp,permalink,media_type',p.date);
        const post=rows.find(r=>sameDay(r.timestamp,p.date)&&isDaily(r.text,p));
        return {id:me.id,post};
      },
      async submit(p,profile,text){
        const c=await call(profile.id+'/threads',{media_type:'IMAGE',image_url:p.feedImageUrl,text},'POST');
        if(!idOk(c.id))fail('Container Threads mancante');
        for(let i=0;i<6;i++){
          const status=await call(c.id,{fields:'status'});
          if(status.status==='FINISHED'){
            const result=await call(profile.id+'/threads_publish',{creation_id:c.id},'POST');
            if(!idOk(result.id))fail('Ricevuta Threads assente');
            const final=await call(result.id,{fields:'id,permalink'});
            return {status:final.permalink?'published':'accepted-unverified',permalink:final.permalink||null};
          }
          if(status.status!=='IN_PROGRESS')fail('Container Threads non pronto');
          if(i<5)await new Promise(r=>setTimeout(r,5000));
        }
        fail('Elaborazione immagine Threads non confermata');
      }
    };
  }
  const version=env.INSTAGRAM_GRAPH_VERSION||'v27.0';
  if(!/^v\d+\.\d+$/.test(version))fail('Versione Meta non valida');
  const call=graphClient('https://graph.facebook.com/'+version+'/',env.FACEBOOK_PAGE_ACCESS_TOKEN,fetcher);
  return {
    async inspect(p){
      const me=await call('me',{fields:'id,name'});
      if(me.id!==FACEBOOK_ID)fail('Pagina Facebook non autorizzata');
      const rows=await graphRows(call,FACEBOOK_ID+'/posts','id,message,created_time,permalink_url',p.date);
      const post=rows.find(r=>sameDay(r.created_time,p.date)&&isDaily(r.message,p));
      return {id:me.id,post};
    },
    async submit(p,profile,text){
      const r=await call(profile.id+'/photos',{url:p.feedImageUrl,caption:text,published:'true'},'POST');
      if(!idOk(r.id))fail('Ricevuta Facebook assente');
      if(!idOk(r.post_id))return {status:'accepted-unverified'};
      const final=await call(r.post_id,{fields:'id,permalink_url'});
      return {status:final.permalink_url?'published':'accepted-unverified',permalink:final.permalink_url||null};
    }
  };
}

// Metricool REST is deliberately optional. Free/Starter plans do not expose
// API tokens. Do not silently buy/upgrade, use an unofficial API or bypass TikTok review.
function metricoolProvider(env,fetcher){
  const token=env.METRICOOL_API_TOKEN;if(!token)fail('API Metricool assente');
  const call=async(path,params={},body,method=body?'POST':'GET')=>{
    const url=new URL(path,'https://app.metricool.com/api/');
    url.search=new URLSearchParams({userId:METRICOOL_USER,blogId:METRICOOL_BRAND,...params}).toString();
    const options={method,headers:{'X-Mc-Auth':token,'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(30000)};
    if(body)options.body=JSON.stringify(body);
    return readJson(await fetcher(url,options),'Metricool');
  };
  const unwrap=x=>x?.data??x;
  return {
    async inspect(p){
      const profiles=unwrap(await call('admin/simpleProfiles'));
      if(!Array.isArray(profiles))fail('Account Metricool non verificabile');
      const brand=profiles.find(r=>String(r.id??r.blogId)===METRICOOL_BRAND);
      if(brand?.networksData?.tiktokData!==TIKTOK_USER)fail('Profilo TikTok non autorizzato');
      const rows=unwrap(await call('v2/scheduler/posts',{start:p.date+'T00:00:00',end:p.date+'T23:59:59',timezone:'Europe/Rome'}));
      if(!Array.isArray(rows))fail('Planner Metricool non verificabile');
      const post=rows.find(r=>r.providers?.some(q=>q.network==='tiktok')&&isDaily(r.text,p));
      return {id:METRICOOL_BRAND,post};
    },
    async submit(p,profile,text){
      // Validate and copy the short-lived signed image BEFORE scheduling it.
      // Refuse to schedule text only; use a draft and verify the attached asset.
      const normalized=unwrap(await call('actions/normalize/image/url',{url:p.imageUrl}));
      const media=typeof normalized==='string'?normalized:normalized?.url;
      let u;try{u=new URL(media);}catch{fail('Foto Metricool non normalizzata');}
      if(u.protocol!=='https:'||!(u.hostname==='metricool.com'||u.hostname.endsWith('.metricool.com'))||u.username||u.password)fail('Foto Metricool non verificata');
      await assertJpeg(u.href,fetcher);
      const localTime=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(Date.now()+120000)).replace(' ','T');
      const body={publicationDate:{dateTime:localTime,timezone:'Europe/Rome'},text,providers:[{network:'tiktok'}],media:[u.href],saveExternalMediaFiles:true,autoPublish:false,draft:true,tiktokData:{privacyOption:'PUBLIC_TO_EVERYONE',commercialContentThirdParty:true,autoAddMusic:false,photoCoverIndex:0}};
      const draft=unwrap(await call('v2/scheduler/posts',{},body));
      const id=String(draft?.id??'');
      if(!idOk(id))fail('Bozza Metricool non confermata');
      const checked=unwrap(await call('v2/scheduler/posts/'+id));
      if(!checked.draft||checked.text!==text||checked.providers?.length!==1||checked.providers[0].network!=='tiktok'||!Array.isArray(checked.media)||checked.media.length!==1||checked.media[0]!==u.href)fail('Bozza Metricool: allegato non verificato, nessun invio');
      await call('v2/scheduler/posts/'+id,{}, {...body,autoPublish:true,draft:false},'PUT');
      const receipt=unwrap(await call('v2/scheduler/posts/'+id));
      const provider=receipt?.providers?.find(q=>q.network==='tiktok');
      return {status:provider?.status==='PUBLISHED'&&provider.publicUrl?'published':'scheduled-unverified',permalink:provider?.status==='PUBLISHED'?provider.publicUrl||null:null};
    }
  };
}
const safeLink=(s,channel)=>{
  try{const u=new URL(s);if(channel==='telegram')return u.origin==='https://t.me'&&new RegExp('^/c/'+TELEGRAM_LINK_ID+'/[0-9]+$').test(u.pathname)&&!u.search&&!u.hash?u.href:null;const domains={threads:['threads.net','threads.com'],facebook:['facebook.com'],tiktok:['tiktok.com']};return u.protocol==='https:'&&domains[channel].some(d=>u.hostname===d||u.hostname.endsWith('.'+d))&&!u.username&&!u.password?u.href:null;}catch{return null;}
};
export async function runChannel(channel,{collectDaily,env=process.env,fetcher=fetch,now=new Date(),provider:injected,redis:injectedRedis}={}){
  if(!channels.includes(channel))return {status:'unknown-channel'};
  const date=dayRome(now), config=configuration(env)[channel];
  if(env.VERCEL_ENV!=='production'||!config.enabled)return {status:'disabled'};
  if(!config.credential||!config.journal)return {status:'configuration-required'};
  let redis,key,claimed=false;
  try{
    const p=await collectDaily();
    if(!validOffer(p,date))return {status:'no-exact-current-offer'};
    const text=channelCaption(channel,p);
    const provider=injected||(channel==='tiktok'?metricoolProvider(env,fetcher):channel==='telegram'?telegramProvider(env,fetcher):metaProvider(channel,env,fetcher));
    redis=injectedRedis||redisClient(env,fetcher);key=rowKey(channel,date);
    const profile=await provider.inspect(p);
    // Reconcile public posts BEFORE taking a claim; never issue a second write.
    if(profile.post){
      const link=safeLink(profile.post.permalink||profile.post.permalink_url||profile.post.providers?.find(x=>x.network===channel&&x.status==='PUBLISHED')?.publicUrl,channel);
      return {status:link?'already-published':'already-present-unverified',permalink:link};
    }
    const bytes=await assertJpeg(channel==='tiktok'?p.imageUrl:p.feedImageUrl,fetcher);
    if(await redis('SET',key,JSON.stringify({status:'claimed'}),'NX','EX',ttl)!=='OK')return {status:'already-claimed'};
    claimed=true;
    // Once claimed, never automatically retry an uncertain provider write.
    const recheck=await provider.inspect(p);
    if(recheck.post){await redis('SET',key,JSON.stringify({status:'already-present'}),'EX',ttl);return {status:'already-present'};}
    const r=await provider.submit(p,recheck,text,bytes);
    const result={status:r.status,permalink:safeLink(r.permalink,channel)};
    await redis('SET',key,JSON.stringify(result),'EX',ttl);
    console.log('pricely central social',channel,date,result.status);
    return result;
  }catch{
    // Do not log request URLs, provider response bodies or tokens.
    if(claimed){try{await redis('SET',key,JSON.stringify({status:'uncertain-no-retry'}),'EX',ttl);}catch{}}
    console.error('pricely central social blocked',channel,date,claimed?'uncertain-no-retry':'preflight-failed');
    return {status:claimed?'uncertain-no-retry':'preflight-failed'};
  }
}
export async function channelStatus(env=process.env,fetcher=fetch){
  const result=configuration(env),date=dayRome();
  if(Object.values(result).some(c=>c.journal)){
    try{
      const redis=redisClient(env,fetcher);
      for(const channel of channels){
        const value=await redis('GET',rowKey(channel,date));
        if(value){const d=JSON.parse(value);result[channel].receipt={status:String(d.status||'unknown'),permalink:safeLink(d.permalink,channel)};}
      }
    }catch{/* Configuration status is still available; no private data leaked. */}
  }
  if(result.telegram.credential){
    try{await telegramProvider(env,fetcher).inspect();result.telegram.connection='ok';}
    catch{result.telegram.connection='unverified';}
  }
  return result;
}

