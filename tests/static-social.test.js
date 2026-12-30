import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {renderOfferPhoto} from '../lib/social-image.js';
import {dailyTikTok} from '../lib/tiktok.js';
import {caption,dayRome,readCard} from '../lib/social.js';

const offer={id:'telegram:B0CCYJ79HR',asin:'B0CCYJ79HR',title:'Electrolux Serie 600',price:284.05,oldPrice:839.99,category:'Casa e cucina',observedAt:new Date().toISOString(),image:'https://m.media-amazon.com/images/I/test.jpg',merchantUrl:'https://example.test/oven',sourceMode:'telegram-signal'};
test('all social formats produce a fixed JPEG, never a video',async()=>{
 const source=await sharp({create:{width:450,height:600,channels:3,background:'#546677'}}).png().toBuffer();
 const qr=await sharp({create:{width:242,height:242,channels:3,background:'#ffffff'}}).png().toBuffer();
 for(const kind of ['post','tiktok','story']){
   const bytes=await renderOfferPhoto({offer,kind},source,qr);
   const meta=await sharp(bytes).metadata();
   assert.equal(meta.format,'jpeg');
   assert.equal(meta.width,1080);
   assert.equal(meta.height,kind==='post'?1350:1920);
   assert.ok(bytes.length>10000);
 }
 await assert.rejects(renderOfferPhoto({offer:{...offer,oldPrice:offer.price},kind:'post'},source),/Prezzi/);
});
test('daily JSON returns signed JPEG links for matching offer, not an MP4',async()=>{
 const old=process.env.INSTAGRAM_ACCESS_TOKEN;process.env.INSTAGRAM_ACCESS_TOKEN='test-only';
 try{
   const date=dayRome();
   const result=await dailyTikTok(async()=>({offers:[offer],amazonSignals:[]}),async()=>({post:{caption:caption(offer,date)}}),async()=>Buffer.from('test'));
   assert.equal(result.ready,true);
   assert.equal(result.matchesInstagram,true);
   assert.equal(result.mediaType,'image/jpeg');
   assert.ok(!result.videoUrl);
   for(const [key,kind] of [['imageUrl','tiktok'],['feedImageUrl','post'],['storyImageUrl','story']]){
     const url=new URL(result[key]),card=readCard(url.searchParams.get('data'),url.searchParams.get('sig'));
     assert.equal(card.kind,kind);
     assert.equal(card.offer.id,offer.id);
     assert.equal(card.offer.price,offer.price);
   }
   assert.ok(!result.caption.includes('Musica'));
 }finally{if(old===undefined)delete process.env.INSTAGRAM_ACCESS_TOKEN;else process.env.INSTAGRAM_ACCESS_TOKEN=old;}
});
