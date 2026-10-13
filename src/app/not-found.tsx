import {getI18n} from '@/lib/i18n/server';
import Link from '@/components/i18n';
export default async function NotFound(){
 const {t,tr,n,locale,dir,href}=await getI18n();
return <section className="empty-state"><h1>{t("الصفحة غير موجودة")}</h1><p>{t("اختر سورة من الفهرس الموثق.")}</p><Link className="primary-button" href="/">{t("العودة إلى أطلس السور")}</Link></section>;}
