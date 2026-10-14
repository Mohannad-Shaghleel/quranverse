import {Heart} from 'lucide-react';
import {kofiDestination,kofiSupportCopy} from '@/lib/kofi-support';
/** External link only: no payment processing or runtime destination configuration. */
export function KofiSupportCard({locale}:{locale:'ar'|'en'}){
 const copy=kofiSupportCopy(locale);
 return <section className="support-card kofi-card" data-support-status="external-link" aria-labelledby="kofi-title">
  <span className="support-sandbox">{copy.eyebrow}</span><h2 id="kofi-title">{copy.title}</h2>
  <div className="kofi-options">
   <div><h3>{copy.oneTime}</h3><p>{copy.oneTimeDetail}</p></div>
   <div><h3>{copy.monthly}</h3><p>{copy.monthlyDetail}</p></div>
  </div>
  <a className="support-continue kofi-action support-motion" href={kofiDestination} target="_blank" rel="noopener noreferrer"><span className="support-shimmer" aria-hidden="true"/>{copy.open}<Heart className="support-heart" size={18} aria-hidden="true"/></a>
  <p className="support-fine">{copy.management}</p><p className="support-fine">{copy.policy}</p>
  <nav aria-label={locale==='ar'?'سياسات الدعم':'Support policies'} className="kofi-policies">
   <a href="https://more.ko-fi.com/terms" target="_blank" rel="noopener noreferrer">{copy.terms} ↗</a>
   <a href="https://help.ko-fi.com/hc/en-us/articles/11191051762461-Supporter-account-settings-FAQ" target="_blank" rel="noopener noreferrer">{copy.cancel} ↗</a>
   <a href="https://help.ko-fi.com/hc/en-us/articles/28169910467869-How-can-a-supporter-get-a-refund" target="_blank" rel="noopener noreferrer">{copy.refund} ↗</a>
  </nav><p className="support-fine">{copy.benefits}</p>
 </section>;
}
