import {test} from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import QRCode from 'qrcode';
import {shortProductTitle,renderOfferPhoto} from '../lib/social-image.js';

test('describes actual Samsung Galaxy Watch accessory in four Italian words',()=>{
  assert.equal(shortProductTitle('Samsung Fabric Band (M/L) per Galaxy Watch9 | Watch8 Series, Blue'),'Cinturino Samsung Galaxy Watch');
  assert.equal(shortProductTitle('Samsung Galaxy Watch9 smartwatch, Blue'),'Samsung Galaxy Watch9 smartwatch');
});
test('retains the original product identity, rather than inventing features',()=>{
  assert.equal(shortProductTitle('Forno elettrico Electrolux EOF6P46VX, inox, 72 litri'),'Forno elettrico Electrolux EOF6P46VX');
  assert.equal(shortProductTitle('Offerta: Custodia rigida MoKo per tablet con supporto'),'Custodia rigida MoKo per tablet');
  assert.equal(shortProductTitle('Samsung, monitor gaming Odyssey G5, 27 pollici'),'Samsung monitor gaming Odyssey G5');
});
test('renders a visible title in all image variants without changing dimensions',async()=>{
  const photo=await sharp({create:{width:400,height:400,channels:3,background:'#78b4e8'}}).jpeg().toBuffer();
  const offer={id:'telegram:B0H2D9RPLG',title:'Samsung Fabric Band (M/L) per Galaxy Watch9 | Watch8 Series, Blue',price:12.63,oldPrice:54.90,category:'Altre occasioni',observedAt:'2026-12-31T10:18:30.000Z'};
  const qr=await QRCode.toBuffer('https://www.pricely.site/?offer=B0H2D9RPLG',{width:242});
  for(const [kind,height,panelY] of [['post',1350,812],['story',1920,865],['tiktok',1920,1025]]){
    const jpeg=await renderOfferPhoto({offer,kind},photo,qr);
    const meta=await sharp(jpeg).metadata();
    assert.equal(meta.width,1080);assert.equal(meta.height,height);assert.equal(meta.format,'jpeg');
    const {data}=await sharp(jpeg).extract({left:140,top:panelY-67,width:740,height:42}).raw().toBuffer({resolveWithObject:true});
    let dark=0;
    for(let i=0;i<data.length;i+=3)if(data[i]<100&&data[i+1]<100&&data[i+2]<100)dark++;
    assert.ok(dark>300,'title visible in '+kind);
  }
});
