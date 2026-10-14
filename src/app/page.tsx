import {getI18n,pageMetadata} from '@/lib/i18n/server';
import { Atlas } from '@/components/atlas';
import Link from '@/components/i18n';
import { ArrowUpLeft, BookOpen, Compass, Route, ShieldCheck, Heart } from 'lucide-react';
import { HomeWorld } from '@/components/home-world';
import { HomeReveal } from '@/components/home-reveal';
import { HomeHero } from '@/components/home-hero';
import { surahs } from '@/lib/surahs';
import { localReaderLinksEnabled, readerLink } from '@/lib/local-reader-link';
import './home.css';
import {canonicalMetadata} from '@/lib/release-mode';
export async function generateMetadata(){const {t}=await getI18n();return pageMetadata('/',t("أطلس القرآن الكريم"));}

export default async function Home() {
 const {t,tr,n,locale,dir,href}=await getI18n();

  const review=await localReaderLinksEnabled();
  const readerLinks=review?Object.fromEntries(surahs.map(s=>[s.id,readerLink(s.id,1,true)])):undefined;
  return <HomeReveal>
    <HomeHero>
      <div className="home-hero-copy"><span className="home-kicker"><span/> {t("QURANVERSE · مساحة للاستكشاف")}</span><h1 id="home-title"><span className="home-title-line">{t("للقراءة مساحة.")}</span><em className="home-title-line">{t("وللاكتشاف أفق.")}</em></h1><p>{t("بداية هادئة مع فهرس القرآن الكريم.")}<br/>{t("تصفّح السور، واستكشف عالمًا بصريًا متصلًا،")}<br className="desktop-break"/> {t("وتعرّف على مصدر كل معلومة.")}</p><div className="home-hero-actions"><Link className="home-primary" href="/world/mosque">{t("استكشف الأجزاء")} <ArrowUpLeft size={20}/></Link><Link className="home-secondary" href={readerLinks?.[1]??'/surah/1'}>{t("اقرأ القرآن")} <BookOpen size={17}/></Link></div><div className="home-hero-footnote"><Compass size={15}/><span>{t("مسارك إلى القراءة مفتوح دائمًا.")}</span></div></div>
      <span className="home-art-caption">{t("عمارة فنية متخيّلة · ليست تصويرًا لمكان تاريخي")}</span>
    </HomeHero>
    <section className="home-features" aria-labelledby="features-title">
      <div className="editorial-heading"><span className="home-kicker">{t("ثلاثة أبواب، وبداية واحدة")}</span><h2 id="features-title" className="kinetic-heading"><span>{t("معرفة تتأنّى.")}</span><span>{t("وتجربة تفتح لك الأفق.")}</span></h2><p>{t("اختر القراءة، أو الاستكشاف، أو معرفة كيف نتحقق من المحتوى.")}</p></div>
      <div className="feature-showcase">
        <Link data-home-reveal className="feature-tile feature-reading" href={readerLinks?.[1]??'/surah/1'}><BookOpen size={31}/><span className="feature-number">{t("01 / القراءة")}</span><h3>{t("مساحة للنص.")}</h3><p>{t("واجهة قراءة واضحة، وتنقّل مباشر بين السور والآيات، مع نص القرآن من Tanzil.")}</p><span className="feature-action">{t("افتح واجهة القراءة")} <ArrowUpLeft size={20}/></span></Link>
        <Link data-home-reveal className="feature-tile feature-explore" href="/world"><Compass size={31}/><span className="feature-number">{t("02 / الاستكشاف")}</span><h3>{t("مساحة للاكتشاف.")}</h3><p>{t("خريطة رمزية تفاعلية، ووجهات متصلة تختار منها رحلتك على مهل.")}</p><span className="feature-action">{t("استكشف الخريطة")} <ArrowUpLeft size={20}/></span></Link>
        <Link data-home-reveal className="feature-tile feature-trust" href="/sources"><ShieldCheck size={31}/><span className="feature-number">{t("03 / المصدر")}</span><h3>{t("معرفة بأمانة.")}</h3><p>{t("اطّلع على الملفات المرجعية وحالة النصوص، وخطوات المراجعة قبل الإتاحة.")}</p><span className="feature-action">{t("تعرّف على المصادر")} <ArrowUpLeft size={20}/></span></Link>
      </div>
    </section>
    <section className="home-index-strip" aria-labelledby="availability-title">
      <header className="availability-heading">
        <div><span className="availability-eyebrow">{t("المتاح الآن")}</span><h2 id="availability-title">{t("بداية بسيطة. ومساحة للاكتشاف.")}</h2></div>
        <svg className="availability-path" viewBox="0 0 180 48" fill="none" aria-hidden="true"><path className="availability-trail" d="M12 32C38 32 42 12 70 12S112 36 138 32L168 16" pathLength="1"/><circle cx="12" cy="32" r="4"/><circle cx="90" cy="17" r="4"/><path d="m160 16 8-8 8 8-8 8Z"/></svg>
      </header>
      <div className="availability-grid">
        <Link className="availability-card" href="#atlas"><span className="availability-icon"><BookOpen size={22}/></span><div className="availability-metric"><strong>{t("١١٤")}</strong><span>{t("سورة في الفهرس")}</span></div><span className="availability-action">{t("تصفّح السور")} <ArrowUpLeft size={17}/></span></Link>
        <Link className="availability-card" href="#map-title"><span className="availability-icon"><Compass size={22}/></span><div className="availability-metric"><strong>{t("٠٣")}</strong><span>{t("وجهات في الخريطة المصغّرة")}</span></div><span className="availability-action">{t("اختر وجهتك")} <ArrowUpLeft size={17}/></span></Link>
        <Link className="availability-card" href="/world/surah/3"><span className="availability-icon"><Route size={22}/></span><div className="availability-metric"><strong>{t("٠١")}</strong><span>{t("رحلة استكشاف · آل عمران")}</span></div><span className="availability-action">{t("استكشف المحطات")} <ArrowUpLeft size={17}/></span></Link>
      </div>
      <p className="availability-note"><ShieldCheck size={16}/> {t("إتاحة النصوص والتفسير تخضع لتوثيق المصدر والمراجعة البشرية.")}</p>
    </section>
    <section className="home-map-section" data-home-reveal aria-labelledby="map-title"><div><span className="home-kicker">{t("اختر بداية رحلتك")}</span><h2 id="map-title">{t("خريطة صغيرة.")}<br/>{t("أفق واسع.")}</h2><p>{t("اختر أحد المباني للتعرّف على السورة وفتح واجهة قراءتها، أو الدخول إلى الرحلة المتاحة.")}</p><span className="home-pending-label">{t("بيئة رمزية · ليست تفسيرًا أو تصويرًا تاريخيًا")}</span></div><HomeWorld readerLinks={readerLinks}/></section>
    <section data-home-reveal className="home-journey" aria-labelledby="journey-title"><div className="home-journey-mark" aria-hidden="true"><Compass size={46}/><small>{t("خمس محطات")} <br/>{t("مسار واحد")}</small></div><div className="home-journey-copy"><span className="home-kicker">{t("التجربة المتاحة · رحلة محلية")}</span><h2 id="journey-title">{t("داخل عالم")} {tr(surahs[2].name)}</h2><p>{t("انتقل بين خمس محطات في بيئة هندسية رمزية. اختر محطة، تعرّف على حالة مادتها، واحفظ زيارتك اختياريًا على جهازك.")}</p><span className="home-pending-label">{t("هيكل تعليمي تجريبي · المادة قيد التوثيق")}</span><div className="home-journey-actions"><Link href="/world/surah/3">{t("ابدأ رحلة الاستكشاف")} <ArrowUpLeft size={18}/></Link><Link href={readerLink(3,1,review)}><BookOpen size={16}/> {t("واجهة قراءة السورة")}</Link></div></div></section>
    <section data-home-reveal className="home-start" aria-labelledby="start-title"><div><span className="home-kicker">{t("خطوات قليلة، مساحة أوسع")}</span><h2 id="start-title">{t("كيف تبدأ؟")}</h2></div><ol><li><span>{t("٠١")}</span><strong>{t("اختر وجهتك")}</strong><p>{t("من الأطلس أو مباني الخريطة.")}</p></li><li><span>{t("٠٢")}</span><strong>{t("افتح بطاقة المعرفة")}</strong><p>{t("بيانات السورة وحالة محتواها.")}</p></li><li><span>{t("٠٣")}</span><strong>{t("واصل بطريقتك")}</strong><p>{t("ادخل الرحلة المتاحة أو واجهة القراءة.")}</p></li></ol><Route aria-hidden="true" size={30}/></section>
    <Atlas readerLinks={readerLinks}/>
    <section data-home-reveal className="home-source-note"><ShieldCheck size={26}/><div><h2>{t("المصدر قبل المعلومة.")}</h2><p>{t("نعتمد على نص قرآني موثّق ومراجعة دقيقة للمصادر. التفسير الميسّر متاح حاليًا في المعاينة المحلية، ويجري استكمال متطلبات توثيق نسخته قبل إتاحته كاملًا في الإصدار العام.")}</p></div><Link href="/sources">{t("المصادر ومنهجية التحقق")} <ArrowUpLeft size={17}/></Link></section>
    <section data-home-reveal className="home-support" aria-labelledby="home-support-title">
      <div><span className="home-kicker">{locale==='ar'?'عطاء اختياري · أثر مستمر':'Voluntary support · Lasting impact'}</span><h2 id="home-support-title">{locale==='ar'?'ساهم في استمرار QuranVerse':'Help QuranVerse Grow'}</h2><p>{locale==='ar'?'مساهمتك الاختيارية تساعدنا على تطوير تجربة قراءة القرآن والتدبر، وإبقائها متاحة مجانًا للجميع.':'Your voluntary support helps us improve QuranVerse and keep the reading experience free for everyone.'}</p></div>
      <Link className="home-support-action support-motion" href="/support"><span className="support-shimmer" aria-hidden="true"/>{locale==='ar'?'ادعم المشروع':'Support QuranVerse'} <Heart className="support-heart" size={18} aria-hidden="true"/></Link>
    </section>
    <footer className="home-ui-attribution"><a href="https://skiper-ui.com" target="_blank" rel="noopener noreferrer" aria-label={locale==='ar'?'إسناد الواجهة: Skiper UI':'UI attribution: Skiper UI'} dir="ltr">Skiper UI</a></footer>
  </HomeReveal>;
}
