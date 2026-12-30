import {dayRome,inspectInstagram,signCard,publish,rankCandidates,offerForExistingPost} from './social.js';
import {photoBytes} from './social-image.js';

// First check the live HTTPS JPEG that Meta will actually request. Only
// publish when the exact daily feed entry still exists and no story is present.
export async function publishMissingStory({date,picked,image},deps={}){
  const inspect=deps.inspect||inspectInstagram,post=deps.publish||publish,fetcher=deps.fetch||fetch,sign=deps.sign||signCard;
  if(date!==dayRome())return null;
  let current=await inspect(date);
  if(!current.post||current.story||!offerForExistingPost(current.post,[picked]))return null;
  const url=sign(picked,date,'story',image);
  const response=await fetcher(url,{signal:AbortSignal.timeout(25000),headers:{Accept:'image/jpeg'}});
  if(!response.ok||!response.headers.get('content-type')?.startsWith('image/jpeg'))throw Error('JPEG storia non disponibile');
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length<10000||bytes.length>8*1024*1024||bytes[0]!==255||bytes[1]!==216)throw Error('JPEG storia non valido');
  current=await inspect(date);
  if(!current.post||current.story||!offerForExistingPost(current.post,[picked]))return null;
  const id=await post({kind:'story',url});
  console.log('pricely story confirmed',date,id);
  return id;
}
export async function recoverStory({date,collect,inspect=inspectInstagram,photo=photoBytes,publishStory=publishMissingStory}){
  const current=await inspect(date);
  if(!current.post||current.story){console.log('pricely story recovery: no missing story for existing post',date);return null;}
  const picked=offerForExistingPost(current.post,rankCandidates(await collect(),Date.now()));
  if(!picked){console.log('pricely story recovery: exact offer no longer current',date);return null;}
  for(const image of [...new Set([picked.image,picked.imageFallback].filter(Boolean))]){
    try{await photo(image);}catch{continue;}
    return publishStory({date,picked,image});
  }
  console.log('pricely story recovery: exact photo unavailable',date);return null;
}
