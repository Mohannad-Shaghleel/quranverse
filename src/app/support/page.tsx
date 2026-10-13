import {getI18n,pageMetadata} from '@/lib/i18n/server';
import type {Metadata} from 'next';
import {SupportCheckout} from '@support-checkout';
import './support.css';
import {canonicalMetadata} from '@/lib/release-mode';

export const dynamic='force-dynamic';
export async function generateMetadata(){const {t}=await getI18n();return pageMetadata('/support',t("ادعم استمرار QuranVerse"));}
export default async function SupportPage(){
 const {t,tr,n,locale,dir,href}=await getI18n();

 return <section className="support-page" aria-labelledby="support-title">
  <div className="support-intro"><span className="support-eyebrow">{t("عطاء اختياري · أثر مستمر")}</span>
   <h1 id="support-title">{t("ادعم استمرار")} <bdi>QuranVerse</bdi></h1>
   <p>{t("يساعد دعمكم الاختياري في تغطية تكاليف الاستضافة والصيانة وتطوير QuranVerse، ليستمر الموقع في تقديم تجربة هادئة وخالية من الإعلانات.")}</p>
   <div className="support-promise"><span aria-hidden="true">◇</span><p>{t("القراءة والاستكشاف متاحان مجانًا دائمًا. دعمك اختياري، لمرة واحدة، ولا يتطلب حسابًا في QuranVerse.")}</p></div>
  </div>
  <SupportCheckout/>
 </section>;
}
