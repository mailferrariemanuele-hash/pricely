import {inspectInstagram} from '../lib/social.js';
export async function GET(){
  // Read-only, returns only public posting status; no secret, media URL or private account data.
  try{
    const x=await inspectInstagram();
    return Response.json({date:x.date,account:x.username,connection:'ok',postPublished:!!x.post,postUrl:x.post?.permalink||null,storyPresent:!!x.story},{headers:{'Cache-Control':'no-store'}});
  }catch{return Response.json({connection:'unverified'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
