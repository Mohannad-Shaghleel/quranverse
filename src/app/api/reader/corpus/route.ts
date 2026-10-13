import {localReaderLinksEnabled} from '@/lib/local-reader-link';
import {localReaderCorpus,publishedReaderCorpus} from '../../../../../database/reader-corpus';
import {isPublicRelease} from '@/lib/release-mode';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const query=new URL(request.url).searchParams,review=query.get('review'),hash=query.get('hash');
 if(hash!==null&&!/^[a-f0-9]{64}$/.test(hash))return new Response(null,{status:400});
 if(review!==null&&(review!=='1'||!await localReaderLinksEnabled()))return new Response(null,{status:404});
 if(!isPublicRelease()&&review!=='1')return new Response(null,{status:404});
 try{const data=review==='1'?localReaderCorpus():publishedReaderCorpus();
  if(!data)return Response.json({error:'PUBLICATION_PENDING'},{status:503,headers:{'Cache-Control':'no-store'}});
  if(hash!==null&&hash!==data.hash)return Response.json({error:'CORPUS_REVISION_UNAVAILABLE'},{status:409,headers:{'Cache-Control':'no-store'}});
  return Response.json({verses:data.verses,hash:data.hash,source:data.source,copyright:data.copyright},{headers:{'Cache-Control':review==='1'?'private, no-store':'public, max-age=3600',ETag:'"'+data.hash+'"','X-Robots-Tag':review==='1'?'noindex, nofollow':'noindex'}});
 }catch{return Response.json({error:'CORPUS_UNAVAILABLE'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
