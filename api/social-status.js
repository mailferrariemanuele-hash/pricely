import {inspectInstagram} from '../lib/social.js';
import {channelStatus} from '../lib/social-dispatch.js';
export async function GET(){
  // Read-only, returns only public posting status; no secret, media URL or private account data.
  try{
    const [x,serverDispatch]=await Promise.all([inspectInstagram(),channelStatus()]);
    return Response.json({date:x.date,account:x.username,connection:'ok',postPublished:!!x.post,postUrl:x.post?.permalink||null,storyPresent:!!x.story,serverDispatch},{headers:{'Cache-Control':'no-store'}});
  }catch{return Response.json({connection:'unverified'},{status:503,headers:{'Cache-Control':'no-store'}});}
}

