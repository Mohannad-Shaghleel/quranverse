'use client';
import Link,{useI18n} from '@/components/i18n';
export default function PageError({reset}:{error:Error;reset:()=>void}){const {t}=useI18n();return <section className="content-panel" role="alert"><h1>{t('تعذر عرض الصفحة')}</h1><p>{t('حاول مرة أخرى أو عد إلى الرئيسية.')}</p><button className="primary-button" onClick={reset}>{t('إعادة المحاولة')}</button> <Link href="/">{t('الرئيسية')}</Link></section>;}
