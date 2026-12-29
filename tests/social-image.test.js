import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {renderProductPhoto} from '../lib/social-image.js';

test('Instagram feed is JPEG of only the product photo, without cropping or overlays',async()=>{
 const source=await sharp({create:{width:264,height:500,channels:3,background:'#1255aa'}}).png().toBuffer();
 const out=await renderProductPhoto(source);
 const meta=await sharp(out).metadata();
 assert.equal(meta.format,'jpeg');
 assert.equal(meta.width,1080);
 assert.equal(meta.height,1350);
 const {data,info}=await sharp(out).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const rgb=(x,y)=>[...data.subarray((y*info.width+x)*info.channels,(y*info.width+x)*info.channels+3)];
 const center=rgb(540,675),edge=rgb(10,675);
 assert.ok(center.every((n,i)=>Math.abs(n-[18,85,170][i])<10));
 assert.ok(edge.every(n=>n>245));
});
