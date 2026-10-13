import 'server-only';
import { headers } from 'next/headers';
import { localReflectionPreviewAllowed } from './visual-reflection';

/** Link selection only; the reader independently enforces its existing preview gate. */
export async function localReaderLinksEnabled():Promise<boolean> {
  const request=await headers(),host=request.get('host'),forwardedHost=request.get('x-forwarded-host');
  const localIp=(ip:string|null)=>ip===null||['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip);
  return localReflectionPreviewAllowed(process.env.QURANVERSE_LOCAL_PREVIEW,host,request.has('forwarded')||!!forwardedHost&&forwardedHost!==host||!localIp(request.get('x-forwarded-for'))||!localIp(request.get('x-real-ip')));
}

export { readerLink } from './reader-route';
