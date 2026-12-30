import test from 'node:test';
import assert from 'node:assert/strict';
import {caption,dayRome} from '../lib/social.js';
import {publishMissingStory,recoverStory} from '../lib/story-recovery.js';

const date=dayRome(),picked={id:'telegram:B0CCYJ79HR',asin:'B0CCYJ79HR',title:'Electrolux Serie 600',price:284.05,oldPrice:839.99,category:'Casa e cucina',observedAt:new Date().toISOString(),image:'https://example.test/oven.jpg',merchantUrl:'https://example.test/oven',sourceMode:'telegram-signal'};
const post={caption:caption(picked,date)};
const jpeg=new Uint8Array(12000);jpeg[0]=255;jpeg[1]=216;
const deps={inspect:async()=>({post,story:null}),fetch:async()=>new Response(jpeg,{headers:{'Content-Type':'image/jpeg'}}),sign:()=> 'https://www.pricely.site/api/social-card.jpg',publish:async()=> 'story-id'};
test('publish only the story for the exact existing feed, after JPEG verification', async()=>{
 assert.equal(await publishMissingStory({date,picked,image:picked.image},deps),'story-id');
});
test('existing stories and mismatched feed offers cannot republish',async()=>{
 const reject=async()=>{throw Error('must not publish')};
 assert.equal(await publishMissingStory({date,picked,image:picked.image},{...deps,inspect:async()=>({post,story:{id:'present'}}),publish:reject}),null);
 assert.equal(await publishMissingStory({date,picked:{...picked,title:'Other product'},image:picked.image},{...deps,publish:reject}),null);
});
test('recheck prevents duplicate after the JPEG is fetched',async()=>{
 let reads=0;
 const result=await publishMissingStory({date,picked,image:picked.image},{...deps,inspect:async()=>({post,story:++reads===2?{id:'present'}:null}),publish:async()=>{throw Error('duplicate')}});
 assert.equal(result,null);
});
test('recovery cannot publish when exact current offer is missing',async()=>{
 assert.equal(await recoverStory({date,inspect:deps.inspect,collect:async()=>({offers:[{...picked,title:'Other product'}]}),photo:async()=>{throw Error('must not fetch')},publishStory:async()=>{throw Error('must not publish')}}),null);
});
