import {test} from 'node:test';
import assert from 'node:assert/strict';
import {caption,dayRome,linkFor,signCard,discount,offerForExistingPost} from '../lib/social.js';
import {dailyTikTok} from '../lib/tiktok.js';
import {configuration,channelCaption,runChannel} from '../lib/social-dispatch.js';

process.env.INSTAGRAM_ACCESS_TOKEN='test-only-not-real';
const now=new Date(),date=dayRome(now);
const exact={id:'telegram:B0TEST1111',asin:'B0TEST1111',title:'Custodia rigida MoKo per tablet con supporto',price:15.99,oldPrice:39.99,merchant:'Amazon',category:'Informatica',sourceMode:'telegram-signal',image:'https://m.media-amazon.com/images/I/test.jpg',merchantUrl:'https://www.amazon.it/dp/B0TEST1111',observedAt:now.toISOString()};
const other={...exact,id:'telegram:B0TEST2222',asin:'B0TEST2222',title:'Secondo prodotto differente',price:6,oldPrice:60};
const originalPost={caption:caption(exact,date),permalink:'https://www.instagram.com/p/TEST/'};
const collect=async()=>({offers:[],amazonSignals:[exact,other]});
const matching=async()=>({post:originalPost,story:{}});
const photo=async()=>Buffer.from('test');
const env={VERCEL_ENV:'production',PRICELY_SERVER_THREADS:'1',PRICELY_SERVER_FACEBOOK:'1',PRICELY_SERVER_TIKTOK:'1',THREADS_ACCESS_TOKEN:'test',FACEBOOK_PAGE_ACCESS_TOKEN:'test',METRICOOL_API_TOKEN:'test',UPSTASH_REDIS_REST_URL:'https://example.upstash.io',UPSTASH_REDIS_REST_TOKEN:'test'};
const jpg=()=>new Response(Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(11000)]),{headers:{'content-type':'image/jpeg'}});
function payload(){
  return {ready:true,matchesInstagram:true,date,offer:{...exact,discount:discount(exact)},productUrl:linkFor(exact),postUrl:originalPost.permalink,mediaType:'image/jpeg',feedImageUrl:signCard(exact,date,'post',exact.image),imageUrl:signCard(exact,date,'tiktok',exact.image)};
}
function fixture(){
  const store=new Map();let sends=0;
  const redis=async(...[command,key,value,mode])=>{
    if(command==='GET')return store.get(key)||null;
    if(command==='SET'){if(mode==='NX'&&store.has(key))return null;store.set(key,value);return 'OK';}
  };
  const provider={inspect:async()=>({id:'correct',post:null}),submit:async()=>{sends++;return {status:'published',permalink:'https://www.threads.net/@ferrari.emanuele.1981/post/TEST'};}};
  const deps={collectDaily:async()=>payload(),env,now,fetcher:async()=>jpg(),provider,redis};
  return {store,provider,deps,sends:()=>sends};
}
test('uses the exact Instagram item even when a different product has a higher discount',async()=>{
  const result=await dailyTikTok(collect,matching,photo);
  assert.equal(result.ready,true);assert.equal(result.matchesInstagram,true);assert.equal(result.offer.id,exact.id);
});
test('refuses any substitute when original disappeared or price changed',async()=>{
  for(const rows of [[other],[{...exact,price:16.99},other]]){
    const r=await dailyTikTok(async()=>({offers:[],amazonSignals:rows}),matching,photo);
    assert.equal(r.ready,false);assert.equal(r.matchesInstagram,false);
  }
});
test('no IG, no photo or ambiguous product all fail closed',async()=>{
  assert.equal((await dailyTikTok(collect,async()=>({post:null}),photo)).ready,false);
  assert.equal((await dailyTikTok(collect,matching,async()=>{throw Error('not available');})).ready,false);
  assert.equal(offerForExistingPost(originalPost,[exact,{...exact,id:'different'}]),null);
});
test('all provider captions contain only the direct Pricely URL and no hours',()=>{
  for(const channel of ['threads','facebook','tiktok']){
    const c=channelCaption(channel,payload());
    assert.deepEqual(c.match(/https?:\/\/\S+/g),[linkFor(exact)]);assert.ok(!/\b\d{2}:\d{2}\b/.test(c));assert.ok(c.includes('affiliazione'));
    if(channel==='threads'){assert.ok(c.length<=500);assert.ok(c.includes('Negozio: Amazon'));}
  }
});
test('no write unless production, credentials, explicit enable and durable journal all present',async()=>{
  const {deps,sends}=fixture();
  assert.equal((await runChannel('threads',{...deps,env:{...env,VERCEL_ENV:'preview'}})).status,'disabled');
  assert.equal((await runChannel('threads',{...deps,env:{...env,PRICELY_SERVER_THREADS:'0'}})).status,'disabled');
  assert.equal((await runChannel('threads',{...deps,env:{...env,THREADS_ACCESS_TOKEN:''}})).status,'configuration-required');
  assert.equal((await runChannel('threads',{...deps,env:{...env,UPSTASH_REDIS_REST_TOKEN:''}})).status,'configuration-required');
  assert.equal(sends(),0);assert.equal(configuration({}).facebook.enabled,false);
});
test('no write if offer mismatch, image signature altered or JPEG unavailable',async()=>{
  const {deps,sends}=fixture();
  assert.equal((await runChannel('threads',{...deps,collectDaily:async()=>({...payload(),matchesInstagram:false})})).status,'no-exact-current-offer');
  assert.equal((await runChannel('threads',{...deps,collectDaily:async()=>({...payload(),feedImageUrl:payload().imageUrl})})).status,'no-exact-current-offer');
  assert.equal((await runChannel('threads',{...deps,fetcher:async()=>new Response('wrong image')})).status,'preflight-failed');
  assert.equal(sends(),0);
});
test('existing public post or connection/account failure prevents write',async()=>{
  const {deps,provider,sends}=fixture();
  provider.inspect=async()=>({id:'correct',post:{permalink:'https://www.threads.net/@ferrari.emanuele.1981/post/ONE'}});
  assert.equal((await runChannel('threads',deps)).status,'already-published');
  provider.inspect=async()=>{throw Error('wrong account');};
  assert.equal((await runChannel('threads',deps)).status,'preflight-failed');
  assert.equal(sends(),0);
});
test('atomic claim prevents a second submission across overlapping executions',async()=>{
  const {deps,sends}=fixture();
  const results=await Promise.all([runChannel('threads',deps),runChannel('threads',deps)]);
  assert.equal(sends(),1);assert.deepEqual(results.map(r=>r.status).sort(),['already-claimed','published']);
});
test('uncertain provider response permanently blocks retry for that date',async()=>{
  const {deps,provider,store}=fixture();let calls=0;
  provider.submit=async()=>{calls++;throw Error('provider timed out');};
  assert.equal((await runChannel('threads',deps)).status,'uncertain-no-retry');
  assert.equal((await runChannel('threads',deps)).status,'already-claimed');
  assert.equal(calls,1);assert.ok([...store.values()][0].includes('uncertain-no-retry'));
});
test('Threads and Facebook provider adapters reject wrong accounts before any POST',async()=>{
  for(const channel of ['threads','facebook']){
    const {deps}=fixture();let writes=0;
    const fetcher=async(url,options)=>{
      if(options.method==='POST')writes++;
      return Response.json({id:'10000',username:'different.user',name:'Different Page'});
    };
    assert.equal((await runChannel(channel,{...deps,provider:null,fetcher})).status,'preflight-failed');
    assert.equal(writes,0);
  }
});
test('Threads adapter verifies the container and actual permalink',async()=>{
  const {deps}=fixture();const requests=[];
  const fetcher=async(url,options)=>{
    const u=new URL(url);if(u.origin==='https://www.pricely.site')return jpg();
    assert.equal(u.origin,'https://graph.threads.net');requests.push([u.pathname,options.method]);
    if(u.pathname.endsWith('/me'))return Response.json({id:'29631228783206084',username:'ferrari.emanuele.1981'});
    if(u.pathname.endsWith('/threads')&&options.method==='GET')return Response.json({data:[]});
    if(u.pathname.endsWith('/threads')&&options.method==='POST'){assert.match(options.body,/media_type=IMAGE/);return Response.json({id:'1000'});}
    if(u.pathname.endsWith('/1000'))return Response.json({status:'FINISHED'});
    if(u.pathname.endsWith('/threads_publish'))return Response.json({id:'2000'});
    if(u.pathname.endsWith('/2000'))return Response.json({id:'2000',permalink:'https://www.threads.net/@ferrari.emanuele.1981/post/ONE'});
    throw Error('unexpected request');
  };
  assert.equal((await runChannel('threads',{...deps,provider:null,fetcher})).status,'published');
  assert.equal(requests.filter(([path,method])=>method==='POST').length,2);
});
test('Facebook adapter publishes only as the pinned Page and verifies its receipt',async()=>{
  const {deps}=fixture();let writes=0;
  const fetcher=async(url,options)=>{
    const u=new URL(url);if(u.origin==='https://www.pricely.site')return jpg();
    assert.equal(u.origin,'https://graph.facebook.com');
    if(u.pathname.endsWith('/me'))return Response.json({id:'1601394219712810',name:'Pricely'});
    if(u.pathname.endsWith('/posts'))return Response.json({data:[]});
    if(u.pathname.endsWith('/photos')){writes++;assert.match(options.body,/published=true/);return Response.json({id:'1000',post_id:'1601394219712810_1000'});}
    if(u.pathname.endsWith('/1601394219712810_1000'))return Response.json({id:'1601394219712810_1000',permalink_url:'https://www.facebook.com/1601394219712810/posts/1000'});
    throw Error('unexpected request');
  };
  assert.equal((await runChannel('facebook',{...deps,provider:null,fetcher})).status,'published');
  assert.equal(writes,1);
});
test('Metricool cannot submit a photo-less or wrong-provider draft',async()=>{
  const {deps}=fixture();let activated=0,draft;
  const fetcher=async(url,opts)=>{
    const u=new URL(url);
    if(u.origin==='https://www.pricely.site'||u.origin==='https://static.metricool.com')return jpg();
    assert.equal(u.origin,'https://app.metricool.com');
    if(u.pathname.endsWith('/simpleProfiles'))return Response.json({data:[{id:7496908,networksData:{tiktokData:'pricely.offerte'}}]});
    if(u.pathname.endsWith('/scheduler/posts')&&opts.method==='GET')return Response.json({data:[]});
    if(u.pathname.endsWith('/normalize/image/url'))return Response.json({data:{url:'https://static.metricool.com/test.jpg'}});
    if(u.pathname.endsWith('/scheduler/posts')&&opts.method==='POST'){draft=JSON.parse(opts.body);assert.equal(draft.draft,true);assert.equal(draft.autoPublish,false);return Response.json({data:{id:123}});}
    if(u.pathname.endsWith('/scheduler/posts/123')&&opts.method==='GET')return Response.json({data:{...draft,media:[]}});
    if(opts.method==='PUT')activated++;
    throw Error('unexpected request');
  };
  assert.equal((await runChannel('tiktok',{...deps,provider:null,fetcher})).status,'uncertain-no-retry');
  assert.equal(activated,0);
});

test('supports a complete Vercel Marketplace KV alias pair, never mixes credential pairs',()=>{
  assert.equal(configuration({KV_REST_API_URL:'https://example.upstash.io',KV_REST_API_TOKEN:'test'}).facebook.journal,true);
  assert.equal(configuration({UPSTASH_REDIS_REST_URL:'https://example.upstash.io',KV_REST_API_TOKEN:'test'}).facebook.journal,false);
  assert.equal(configuration({KV_REST_API_URL:'https://example.upstash.io',UPSTASH_REDIS_REST_TOKEN:'test'}).facebook.journal,false);
});

const tgEnv={...env,PRICELY_SERVER_TELEGRAM:'1',TELEGRAM_CHAT_ID:'-1005888969504',TELEGRAM_BOT_TOKEN:'123456789:testtoken',TELEGRAM_BOT_USERNAME:'pricely_test_bot'};
function telegramFixture({chatId=-1005888969504,chatType='channel',canPost=true,linkedChatId,failSend=false}={}){
  const {deps}=fixture();const requests=[];
  const fetcher=async(url,options)=>{
    const u=new URL(url);
    if(u.origin==='https://www.pricely.site')return jpg();
    assert.equal(u.origin,'https://api.telegram.org');
    const method=u.pathname.split('/').pop();requests.push(method);
    const ok=result=>Response.json({ok:true,result});
    if(method==='getMe')return ok({id:42,is_bot:true,username:'pricely_test_bot'});
    if(method==='getChat'){assert.equal(JSON.parse(options.body).chat_id,tgEnv.TELEGRAM_CHAT_ID);return ok({id:chatId,type:chatType,linked_chat_id:linkedChatId});}
    if(method==='getChatMember'){assert.equal(JSON.parse(options.body).user_id,42);return ok({status:'administrator',user:{id:42},can_post_messages:canPost});}
    if(method==='sendPhoto'){
      assert.equal(options.body.get('chat_id'),tgEnv.TELEGRAM_CHAT_ID);
      assert.ok(options.body.get('photo').size>10000);
      assert.ok(options.body.get('caption').startsWith(linkFor(exact)));
      assert.equal(JSON.parse(options.body.get('reply_markup')).inline_keyboard[0][0].url,linkFor(exact));
      if(failSend)throw Error('timeout');
      return ok({message_id:7,chat:{id:chatId},photo:[{file_id:'test'}]});
    }
    throw Error('unexpected request');
  };
  return {deps:{...deps,provider:null,env:tgEnv,fetcher},requests};
}
test('Telegram sends verified photo and direct product button exactly once',async()=>{
  const {deps,requests}=telegramFixture();
  const results=await Promise.all([runChannel('telegram',deps),runChannel('telegram',deps)]);
  assert.deepEqual(results.map(r=>r.status).sort(),['already-claimed','published']);
  assert.equal(results.find(r=>r.status==='published').permalink,'https://t.me/c/5888969504/7');
  assert.equal(requests.filter(x=>x==='sendPhoto').length,1);
});
test('Telegram refuses wrong chat, group, discussion or missing permission',async()=>{
  for(const options of [{chatId:-10012345},{chatType:'supergroup'},{linkedChatId:1234},{canPost:false}]){
    const {deps,requests}=telegramFixture(options);
    assert.equal((await runChannel('telegram',deps)).status,'preflight-failed');
    assert.ok(!requests.includes('sendPhoto'));
  }
});
test('Telegram requires explicit activation and does not retry unknown send result',async()=>{
  const {deps,requests}=telegramFixture({failSend:true});
  assert.equal((await runChannel('telegram',{...deps,env:{...tgEnv,PRICELY_SERVER_TELEGRAM:'0'}})).status,'disabled');
  assert.equal((await runChannel('telegram',{...deps,env:{...tgEnv,TELEGRAM_CHAT_ID:'-10012345'}})).status,'configuration-required');
  assert.equal((await runChannel('telegram',deps)).status,'uncertain-no-retry');
  assert.equal((await runChannel('telegram',deps)).status,'already-claimed');
  assert.equal(requests.filter(x=>x==='sendPhoto').length,1);
});
