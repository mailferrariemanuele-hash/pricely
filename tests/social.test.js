import test from 'node:test';
import assert from 'node:assert/strict';
import {rankCandidates,linkFor,caption,signCard,readCard,dayRome,inspectInstagram,publish,PROFILE,postedOfferLink,offerForExistingPost} from '../lib/social.js';

const date=dayRome(),now=Date.now();
const o={id:'awin:10139:1',title:'TV prova',category:'Elettronica',price:100,oldPrice:500,merchant:'Unieuro',merchantUrl:'https://www.awin1.com/abc',image:'https://www.unieuro.it/img.jpg',sourceMode:'awin',observedAt:new Date(now).toISOString()};
test('rank real pairs, exclude conditional, obsolete and incomplete',()=>{
 const bad=[{...o,id:'missing',oldPrice:0},{...o,id:'conditional',conditional:true,price:1},{...o,id:'old',price:1,observedAt:new Date(now-25*3600000).toISOString()},{...o,id:'no-image',image:'',price:1}];
 assert.deepEqual(rankCandidates({offers:[...bad,{...o,id:'second',price:250},o]},now).map(x=>x.id),[o.id,'second']);
});
test('direct product link and caption contain actual offer and affiliate disclosure',()=>{
 const u=new URL(linkFor(o));assert.equal(u.hostname,'www.pricely.site');assert.equal(u.searchParams.get('offer'),o.id);
 assert.match(caption(o,date),/-80%/);assert.match(caption(o,date),/affiliazione/);
 assert.equal(u.searchParams.has('name'),false);
 const signal={...o,asin:'B0FSYC4DL2',merchant:'Amazon.it',title:'Maglione prova',sourceMode:'telegram-signal',sourceUrl:'https://t.me/prova/123',referenceLabel:'Prezzo di riferimento segnalato'};
 const text=caption(signal,date);
 assert.deepEqual(text.match(/https?:\/\/\S+/g),['https://pricely.site']);
 assert.match(text,/Link in bio/);
 assert.ok(!/Amazon\.it|t\.me|Prezzo di riferimento/i.test(text));
 assert.match(text,/Rilevato da segnalazione: \d{2}\/\d{2}\./);
 assert.ok(text.includes(date));
 assert.doesNotMatch(text,/\b\d{1,2}:\d{2}\b/);
 const previous=text.replace(/(Rilevato da segnalazione: \d{2}\/\d{2})\./,'$1, 12:22.');
 assert.equal(offerForExistingPost({caption:previous},[signal]),signal);
 assert.equal(postedOfferLink({caption:text}),null);
 assert.equal(offerForExistingPost({caption:text},[signal,{...signal,id:'dup',asin:'B0CL9625YG'}]),null);
 assert.equal(offerForExistingPost({caption:text},[{...signal,price:200}]),null);
 assert.equal(offerForExistingPost({caption:text},[signal]),signal);
 assert.equal(offerForExistingPost({caption:'https://pricely.site/?offer='+signal.asin+'&name=prova'},[signal]),signal);
 assert.equal(postedOfferLink({caption:'https://www.amazon.it/dp/'+signal.asin}),null);
});
test('photo link signed and tampering rejected',()=>{
 process.env.INSTAGRAM_ACCESS_TOKEN='test-token-not-a-real-secret';
 const u=new URL(signCard(o,date,'story',o.image)),d=u.searchParams.get('data'),sig=u.searchParams.get('sig');
 assert.equal(readCard(d,sig).offer.id,o.id);assert.equal(readCard(d+'a',sig),null);
 assert.ok(!u.toString().includes('test-token'));
});
test('checks exact account, daily post and stories',async()=>{
 const call=async(path)=>path===PROFILE?{id:PROFILE,username:'pricely.site'}:path.endsWith('/media')?{data:[{id:'p',caption:'💥 BOMBA DELLA GIORNATA · '+date}]}:{data:[{id:'s',timestamp:new Date().toISOString()}]};
 const x=await inspectInstagram(date,call);assert.equal(x.post.id,'p');assert.equal(x.story.id,'s');
});
test('publishes only after media processing, story has no sticker parameter',async()=>{
 const calls=[];const call=async(path,params,method)=>{calls.push({path,params,method});return path.endsWith('/media')?{id:'container'}:path==='container'?{status_code:'FINISHED'}:{id:'published'}};
 assert.equal(await publish({kind:'story',url:'https://pricely.site/image',call}),'published');
 assert.deepEqual(calls[0].params,{image_url:'https://pricely.site/image',media_type:'STORIES'});
 assert.equal(calls[2].params.creation_id,'container');
});
