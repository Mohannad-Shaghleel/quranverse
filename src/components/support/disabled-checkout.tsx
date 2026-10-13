import {getI18n} from '@/lib/i18n/server';
/** Public-build alias: no payment SDK, provider credentials or checkout component imports. */
export async function SupportCheckout(){
 const {t,tr,n,locale,dir,href}=await getI18n();
return <div className="support-card" role="status"><h2>{t("الدعم المالي سيتاح قريبًا")}</h2><p>{t("استقبال المدفوعات معطّل في هذه النسخة. القراءة والاستكشاف لا يتطلبان دفعًا.")}</p></div>;}
