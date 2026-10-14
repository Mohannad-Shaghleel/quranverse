import type {Metadata,MetadataRoute} from 'next';
import {surahs} from './surahs.ts';
import {juzRegistry} from './juz-registry.ts';
import {surahWorldRegistry} from './surah-world-registry.ts';
import {locales,localeHref,stripLocale,type Locale} from './i18n/routing.ts';
import {publicSiteOrigin,isPublicRelease} from './release-mode.ts';

export type SeoConfig={origin:string|null;indexingApproved:boolean};
type PageKind='WebPage'|'CollectionPage';
type Copy={title:string;description:string};
type Entry={path:string;kind:PageKind;ar:Copy;en:Copy};
const entry=(path:string,kind:PageKind,ar:Copy,en:Copy):Entry=>({path,kind,ar,en});
/** Public navigation metadata only. No religious explanations, private data or GPU dependencies. */
export const seoRoutes:readonly Entry[]=[
 entry('/','CollectionPage',{title:'القرآن الكريم وأطلس السور',description:'اقرأ القرآن الكريم من نص Tanzil العثماني، وتصفّح فهرس 114 سورة، واحفظ موضع قراءتك واستكشف بيئات معمارية فنية.'},{title:'Read the Quran & Explore the Surah Atlas',description:'Read the Tanzil Uthmani Quran, browse all 114 Surahs, save your reading position and explore artistic architectural environments.'}),
 entry('/sources','WebPage',{title:'مصادر القرآن ومنهجية التحقق',description:'تعرف إلى مصدر Tanzil العثماني وشروطه، وخريطة صفحات المصحف، والفصل بين التحقق البرمجي وقرار الإصدار وإتاحة التفسير الميسّر.'},{title:'Quran Sources & Verification Method',description:'Review the Tanzil Uthmani source, its terms, Mushaf pagination, automated integrity checks and the current public and private Tafsir boundary.'}),
 entry('/support','WebPage',{title:'ادعم استمرار QuranVerse',description:'دعم اختياري لمشروع QuranVerse عبر Ko-fi، لمرة واحدة أو بعضوية شهرية. تبقى قراءة القرآن مجانية، ويتولى المزود معالجة المدفوعات.'},{title:'Support QuranVerse',description:'Optional support for QuranVerse through Ko-fi, with one-time support or monthly memberships. Quran reading stays free; the provider handles payments.'}),
 entry('/world/mosque','CollectionPage',{title:'المسجد الرئيسي ورحلات الأجزاء',description:'ابدأ من المسجد الرئيسي واختر أحد الأجزاء الثلاثين للاستكشاف، ثم انتقل إلى السور أو قارئ المصحف. عمارة فنية وليست تصويرًا تاريخيًا.'},{title:'Main Mosque & Juz Journeys',description:'Start in the main mosque, choose one of 30 Juz journeys, then enter a Surah environment or the Mushaf reader. Artistic architecture, not a historical depiction.'}),
 ...surahs.map(s=>entry(`/surah/${s.id}`,'WebPage',{title:`سورة ${s.name} مكتوبة بالرسم العثماني`,description:`اقرأ سورة ${s.name}، السورة رقم ${s.id} وعدد آياتها ${s.verses}، من نص Tanzil العثماني برواية حفص. تنقّل بين صفحات المصحف واحفظ موضع القراءة.`},{title:`Surah ${s.englishName} — Read the Quran`,description:`Read Surah ${s.englishName}, chapter ${s.id} with ${s.verses} Ayahs, from the Tanzil Uthmani Hafs text. Navigate Mushaf pages and save your reading position.`})),
 ...juzRegistry.map(j=>entry(`/world/juz/${j.id}`,'CollectionPage',{title:`استكشاف الجزء ${j.id}`,description:`استكشف مبنى الجزء ${j.id} ومحطاته في QuranVerse، وافتح السور المرتبطة به في القارئ. بيئة معمارية فنية، مع تنقل واضح وعرض ثنائي الأبعاد.`},{title:`Explore Juz ${j.id}`,description:`Explore the Juz ${j.id} building and its stations in QuranVerse, then open its Surahs in the reader. An artistic environment with guided navigation and a 2D view.`})),
 ...surahWorldRegistry.map(w=>{const s=surahs[w.surahId-1];return entry(w.route,'WebPage',{title:`رحلة استكشاف سورة ${s.name}`,description:`استكشف البيئة الفنية المرتبطة بسورة ${s.name} في QuranVerse، واختر محطة أو انتقل إلى القراءة. هذه بيئة رمزية وليست تفسيرًا للقرآن.`},{title:`Explore Surah ${s.englishName}`,description:`Explore the artistic environment associated with Surah ${s.englishName} in QuranVerse. Choose a station or read the Surah; the environment is not Quranic interpretation.`});}),
];
const byPath=new Map(seoRoutes.map(r=>[r.path,r]));
export function canonicalPath(input:string){
 if(!input.startsWith('/')||input.startsWith('//')||/[\\\u0000-\u001f]/.test(input))return null;
 let path=stripLocale(input.split(/[?#]/,1)[0]).replace(/\/$/,'')||'/';
 // Existing public /world navigation already redirects to the main mosque.
 if(path==='/world')path='/world/mosque';
 return byPath.has(path)?path:null;
}
export function seoCopy(input:string,locale:Locale){const path=canonicalPath(input);return path?byPath.get(path)![locale]:null;}
/** A configured HTTPS origin does not itself authorize indexing. Preview hosts never qualify. */
export function launchOrigin(origin:string|null){
 if(!publicSiteOrigin(origin??undefined))return false;const host=new URL(origin!).hostname.toLowerCase();
 return !/^(localhost|127\.|0\.|\[::1\])/.test(host)&&!/(^|\.)(example\.(com|org|net)|localhost)$|\.(invalid|test|example|local)$/.test(host);
}
export function siteSeoConfig():SeoConfig{return{origin:publicSiteOrigin(),indexingApproved:isPublicRelease()&&process.env.QURANVERSE_INDEXING_APPROVAL==='owner-approved-launch'};}
export function canIndex(config:SeoConfig){return config.indexingApproved&&!!config.origin&&launchOrigin(config.origin);}
export function buildPageMetadata(input:string,locale:Locale,fallback:Copy,config=siteSeoConfig(),privatePreview=false):Metadata{
 const path=canonicalPath(input),copy=path?byPath.get(path)![locale]:fallback,canonical=config.origin&&path?config.origin+localeHref(path,locale):undefined;
 const image=config.origin?{url:config.origin+`/${locale}/opengraph-image`,width:1200,height:630,alt:'QuranVerse'}:null;
 return {title:{absolute:`${copy.title} | QuranVerse`},description:copy.description,
  alternates:canonical&&!privatePreview?{canonical,languages:{ar:config.origin+localeHref(path!,'ar'),en:config.origin+localeHref(path!,'en'),'x-default':config.origin+localeHref(path!,'ar')}}:undefined,
  openGraph:{type:'website',title:copy.title,description:copy.description,...(canonical&&!privatePreview?{url:canonical}:{}),locale:locale==='ar'?'ar':'en',alternateLocale:locale==='ar'?'en':'ar',siteName:'QuranVerse',images:image?[image]:[]},
  twitter:{card:'summary_large_image',title:copy.title,description:copy.description,images:image?[image.url]:[]},
  robots:{index:!!path&&!privatePreview&&canIndex(config),follow:!!path&&!privatePreview&&canIndex(config),...(privatePreview?{noarchive:true}:{})},
 };
}
export function buildSitemap(config=siteSeoConfig()):MetadataRoute.Sitemap{
 if(!canIndex(config))return[];
 return seoRoutes.flatMap(r=>locales.map(locale=>({url:config.origin+localeHref(r.path,locale),alternates:{languages:{ar:config.origin+localeHref(r.path,'ar'),en:config.origin+localeHref(r.path,'en'),'x-default':config.origin+localeHref(r.path,'ar')}}})));
}
export function buildRobots(config=siteSeoConfig()):MetadataRoute.Robots{
 if(!canIndex(config))return{rules:{userAgent:'*',disallow:'/'}};
 // No decision on training-specific bots is implied; the owner reviews that policy at launch.
 return{rules:{userAgent:'*',allow:'/',disallow:['/dev/','/api/','/artifacts/','/database/','/preview-data/','/ar/knowledge','/en/knowledge','/*?*review=','/*?*q=']},sitemap:config.origin+'/sitemap.xml'};
}
export function pageStructuredData(input:string,locale:Locale,config=siteSeoConfig()){
 const path=canonicalPath(input);if(!config.origin||!path)return null;
 const r=byPath.get(path)!,copy=r[locale],url=config.origin+localeHref(path,locale),home=config.origin+localeHref('/',locale);
 const crumbs=[{name:'QuranVerse',item:home},...(path==='/'?[]:[{name:copy.title,item:url}])];
 return {'@context':'https://schema.org','@graph':[
  {'@type':'WebSite','@id':config.origin+'/#website',url:config.origin,name:'QuranVerse',inLanguage:['ar','en']},
  {'@type':r.kind,'@id':url+'#webpage',url,name:copy.title,description:copy.description,inLanguage:locale,isPartOf:{'@id':config.origin+'/#website'},breadcrumb:{'@id':url+'#breadcrumb'}},
  {'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:crumbs.map((c,i)=>({'@type':'ListItem',position:i+1,...c}))},
 ]};
}
export function serializeStructuredData(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');}
