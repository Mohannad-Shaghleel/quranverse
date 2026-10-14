'use client';
import {useI18n,useLocaleHandoff} from '@/components/i18n';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, Check, ChevronDown, Maximize2, Minimize2, Search, Settings2, X } from 'lucide-react';
import { surahs } from '../lib/surahs';
import { arNumber } from '../lib/format';
import { juzRegistry } from '../lib/juz-registry';
import { mushafPageForId, mushafPageForVerse } from '../lib/mushaf-pages';
import { isMuyassarEntry, type MuyassarEntry } from '../lib/muyassar';
import {verifyReaderResponse,type ReaderVerse} from '../lib/reader-corpus';
import {isQuranencEntry,externalMuyassarLink,type QuranencEntry} from '../lib/quranenc-muyassar';
import './mushaf-reader.css';

type Verse = { id:number; surah_number:number; ayah_number:number; text_ar:string; source_id:number; page_number:number };
type Position = { version:1; page:number; surah:number; ayah:number };
type Source = { name:string; version:string; narration:string; sha256:string; officialUrl:string; licenseUrl:string; license:string };
export type MushafReaderProps = { lazyEndpoint?:string; corpusHash?:string; published?:boolean; tafsirEnabled?:boolean; tafsirMode?:'external'|'quranenc-preview'|'legacy-preview'; workspace?:boolean; onReferenceChange?:(reference:{surah:number;ayah:number})=>void; verses:Verse[]; initialSurah:number; initialAyah:number; initialPage?:number; source:Source; copyright:string };
const POSITION_KEY='quranverse.reader-position.v1';
const BOOKMARK_KEY='quranverse.reader-bookmark.v1';
const PREFERENCES_KEY='quranverse.reader-preferences.v1';

function readPosition(key:string):Position|null {
  try {
    const value=JSON.parse(localStorage.getItem(key)||'null');
    if(!value || value.version!==1 || !Number.isInteger(value.page) || !Number.isInteger(value.surah) || !Number.isInteger(value.ayah))return null;
    const page=mushafPageForVerse(value.surah,value.ayah);
    return page?.id===value.page ? {version:1,page:value.page,surah:value.surah,ayah:value.ayah}:null;
  }catch{return null;}
}

export function MushafReader({verses,initialSurah,initialAyah,initialPage,source,copyright,workspace=false,onReferenceChange,lazyEndpoint,corpusHash,published=false,tafsirEnabled=true,tafsirMode=published?'external':'quranenc-preview'}:MushafReaderProps) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const restored=useLocaleHandoff('reader',():{fontSize:number;focused:boolean;spread:boolean;textSearch:string;search:string}=>({fontSize,focused,spread,textSearch,search}));
  const [loadedVerses,setLoadedVerses]=useState(verses);
  const corpusPromise=useRef<Promise<ReaderVerse[]>|null>(null),corpusAbort=useRef<AbortController|null>(null),navigationTicket=useRef(0);
  function ensureCorpus(){
    if(!lazyEndpoint||!corpusHash)return Promise.resolve(loadedVerses);
    if(!corpusPromise.current||corpusAbort.current?.signal.aborted){
      const controller=new AbortController();corpusAbort.current=controller;
      // Version the public cache by the exact validated payload, not a mutable URL.
      const endpoint=published?`${lazyEndpoint}${lazyEndpoint.includes('?')?'&':'?'}hash=${corpusHash}`:lazyEndpoint;
      corpusPromise.current=fetch(endpoint,{signal:controller.signal})
        .then(r=>{if(!r.ok)throw Error('Unavailable');return r.json();})
        .then(value=>verifyReaderResponse(value,corpusHash))
        .then(rows=>{if(!controller.signal.aborted)setLoadedVerses(rows);return rows;})
        .catch(error=>{if(corpusAbort.current===controller)corpusPromise.current=null;throw error;});
    }
    return corpusPromise.current;
  }
  useEffect(()=>{if(lazyEndpoint)void ensureCorpus().catch(error=>{if(error?.name!=='AbortError')setMessage("تعذر تحميل بيانات التنقل؛ الصفحة الحالية محفوظة. أعد المحاولة.");});return()=>corpusAbort.current?.abort();},[lazyEndpoint,corpusHash]);
  const initial=mushafPageForId(initialPage||0) || mushafPageForVerse(initialSurah,initialAyah) || mushafPageForId(1)!;
  const [pageId,setPageId]=useState(initial.id);
  const [selected,setSelected]=useState<{surah:number;ayah:number}|null>(initialAyah>1||initialSurah!==initial.start.surahId?{surah:initialSurah,ayah:initialAyah}:null);
  const [fontSize,setFontSize]=useState<number>(restored?.fontSize??30);
  const [focused,setFocused]=useState<boolean>(restored?.focused??false);
  const [spread,setSpread]=useState<boolean>(restored?.spread??true);
  const [wide,setWide]=useState(false);
  const [search,setSearch]=useState<string>(restored?.search??'');
  const [textSearch,setTextSearch]=useState<string>(restored?.textSearch??'');
  const [jumpSurah,setJumpSurah]=useState(initialSurah);
  const [jumpAyah,setJumpAyah]=useState(String(initialAyah));
  const [jumpPage,setJumpPage]=useState(String(initial.id));
  const [resume,setResume]=useState<Position|null>(null);
  const [bookmark,setBookmark]=useState<Position|null>(null);
  const [ready,setReady]=useState(false);
  const [message,setMessage]=useState('');
  const [tafsirState,setTafsirState]=useState<'idle'|'loading'|'ready'|'unavailable'>('idle');
  const [quranencEntry,setQuranencEntry]=useState<QuranencEntry|null>(null);
  const [tafsirEntry,setTafsirEntry]=useState<MuyassarEntry|null>(null);
  const tafsirRequest=useRef<AbortController|null>(null);
  const selector=useRef<HTMLDialogElement>(null);
  const settings=useRef<HTMLDialogElement>(null);
  const tafsir=useRef<HTMLDialogElement>(null);
  const pageTop=useRef<HTMLDivElement>(null);
  const pagingScroll=useRef<{x:number;y:number}|null>(null);
  const lastTrigger=useRef<HTMLElement|null>(null);
  const verseIndex=useMemo(()=>new Map(loadedVerses.map(v=>[`${v.surah_number}:${v.ayah_number}`,v])),[loadedVerses]);
  const page=mushafPageForId(pageId)!;
  const currentSurah=surahs.find(s=>s.id===(selected?.surah||page.start.surahId))!;
  const currentReference=selected?{surahId:selected.surah,ayah:selected.ayah}:page.start;
  const currentJuz=[...juzRegistry].reverse().find(j=>j.start.surahId<currentReference.surahId || (j.start.surahId===currentReference.surahId&&j.start.ayah<=currentReference.ayah))!;
  const showSpread=spread&&wide&&pageId<604;
  const renderSpread=spread&&pageId<604;
  const atEnd=pageId+(showSpread?1:0)>=604;
  const pages=renderSpread?[page,mushafPageForId(pageId+1)!]:[page];
  const selection=selected?verseIndex.get(`${selected.surah}:${selected.ayah}`):null;

  function openDialog(dialog:HTMLDialogElement|null,trigger:HTMLElement) {lastTrigger.current=trigger;dialog?.showModal();}
  function restoreFocus(){lastTrigger.current?.focus({preventScroll:true});}
  async function openTafsir(trigger:HTMLElement){
    if(!selected)return;
    tafsirRequest.current?.abort();
    const controller=new AbortController();tafsirRequest.current=controller;
    setTafsirEntry(null);setQuranencEntry(null);setTafsirState('loading');openDialog(tafsir.current,trigger);
    if(tafsirMode==='external'){setTafsirState('idle');return;}
    try{
      const response=await fetch(`/api/local-review/${tafsirMode==='quranenc-preview'?'quranenc-muyassar':'tafsir'}?review=1&surah=${selected.surah}&ayah=${selected.ayah}`,{cache:'no-store',signal:controller.signal});
      if(!response.ok)throw Error('Unavailable');
      const value:unknown=await response.json();
      if(tafsirMode==='quranenc-preview'){if(!isQuranencEntry(value)||value.surah!==selected.surah||value.ayah!==selected.ayah)throw Error('Invalid Tafsir response');if(!controller.signal.aborted){setQuranencEntry(value);setTafsirState('ready');}return;}
      if(!isMuyassarEntry(value)||value.surah!==selected.surah||value.ayah!==selected.ayah)throw Error('Invalid Tafsir response');
      if(!controller.signal.aborted){setTafsirEntry(value);setTafsirState('ready');}
    }catch{if(!controller.signal.aborted)setTafsirState('unavailable');}
  }
  function closeTafsir(){tafsirRequest.current?.abort();setQuranencEntry(null);setTafsirEntry(null);setTafsirState('idle');restoreFocus();}
  useEffect(()=>()=>tafsirRequest.current?.abort(),[]);
  async function navigate(next:number,reference?:{surah:number;ayah:number},push:boolean|'replace'=true,keepViewport=false) {
    const ticket=++navigationTicket.current;
    try{await ensureCorpus();}catch{setMessage("تعذر التحقق من بيانات التنقل؛ لم نعرض نصًا بديلًا.");return;}
    if(ticket!==navigationTicket.current)return;
    const target=mushafPageForId(next);if(!target)return;
    pagingScroll.current=keepViewport&&!workspace?{x:window.scrollX,y:window.scrollY}:null;
    const anchor=reference||{surah:target.start.surahId,ayah:target.start.ayah};
    setPageId(next);setJumpPage(String(next));setSelected(reference||null);setJumpSurah(anchor.surah);setJumpAyah(String(anchor.ayah));setMessage('');
    const url=workspace?`/dev/tadabbur?surah=${anchor.surah}&ayah=${anchor.ayah}`:`/surah/${anchor.surah}?${published?'':'review=1&'}ayah=${anchor.ayah}&page=${next}`;
    if(push)window.history[push==='replace'?'replaceState':'pushState'](null,'',href(url));
    if(workspace)pageTop.current?.closest<HTMLElement>('[data-tadabbur-reader]')?.scrollTo({top:0,behavior:'instant'});
    else if(!keepViewport)pageTop.current?.scrollIntoView({behavior:'instant',block:'start'});
  }
  function turnPage(next:number){void navigate(next,undefined,true,true);}
  useLayoutEffect(()=>{
    const saved=pagingScroll.current;if(!saved)return;pagingScroll.current=null;
    // Preserve the viewport after a page turn; native document limits still apply.
    window.scrollTo({left:saved.x,top:saved.y,behavior:'instant'});
  },[pageId]);
  useEffect(()=>{
    // A selected Ayah on the second sheet remains the active page after narrowing.
    if(!ready||showSpread||!selected)return;
    const selectedPage=mushafPageForVerse(selected.surah,selected.ayah);
    if(selectedPage?.id===pageId+1)void navigate(selectedPage.id,selected,'replace',true);
  },[ready,showSpread,selected,pageId]);
  function goVerse(surah:number,ayah:number) {const destination=mushafPageForVerse(surah,ayah);if(destination)navigate(destination.id,{surah,ayah});}
  function position():Position {
    const selectedPage=selected?mushafPageForVerse(selected.surah,selected.ayah):undefined;
    const anchor=selected&&selectedPage?selected:{surah:page.start.surahId,ayah:page.start.ayah};
    return {version:1,page:selectedPage?.id||pageId,...anchor};
  }
  const currentPosition=position();
  const isBookmarked=!!bookmark&&bookmark.page===currentPosition.page&&bookmark.surah===currentPosition.surah&&bookmark.ayah===currentPosition.ayah;
  function saveBookmark(){const value=position();try{
    if(isBookmarked){localStorage.removeItem(BOOKMARK_KEY);setBookmark(null);setMessage("أُزيلت العلامة المرجعية");}
    else{localStorage.setItem(BOOKMARK_KEY,JSON.stringify(value));setBookmark(value);setMessage("تم حفظ موضع القراءة");}
  }catch{setMessage("تعذر الحفظ في هذا المتصفح");}}

  useEffect(()=>{
    setResume(readPosition(POSITION_KEY));setBookmark(readPosition(BOOKMARK_KEY));
    try{const value=JSON.parse(localStorage.getItem(PREFERENCES_KEY)||'null');
      if(value?.version===1){if(Number.isInteger(value.fontSize)&&value.fontSize>=26&&value.fontSize<=42)setFontSize(value.fontSize);if(typeof value.spread==='boolean')setSpread(value.spread);}
    }catch{/* Optional preferences never block reading. */}
    setReady(true);
    const media=window.matchMedia('(min-width: 1024px)');const update=()=>setWide(media.matches);update();media.addEventListener('change',update);
    return()=>media.removeEventListener('change',update);
  },[]);
  useEffect(()=>{if(ready)try{localStorage.setItem(PREFERENCES_KEY,JSON.stringify({version:1,fontSize,spread}));}catch{/* Keep controls usable when browser storage is unavailable. */}},[ready,fontSize,spread]);
  useEffect(()=>{if(ready)try{localStorage.setItem(POSITION_KEY,JSON.stringify(position()));}catch{/* Reading is available without storage. */}},[ready,pageId,selected]);
  useEffect(()=>{
    if(!selected)return;
    let cancelled=false;
    const reveal=()=>{
      if(cancelled)return;
      const target=document.getElementById(`ayah-${selected.surah}-${selected.ayah}`);
      const viewport=workspace?target?.closest<HTMLElement>('[data-tadabbur-reader]'):null;
      if(viewport&&target)viewport.scrollTop+=target.getBoundingClientRect().top-viewport.getBoundingClientRect().top-viewport.clientHeight/2+target.getBoundingClientRect().height/2;
      else target?.scrollIntoView({behavior:'instant',block:'center'});
    };
    // Use final font metrics so a direct Ayah jump also lands correctly on small screens.
    if(document.fonts.status==='loading')void document.fonts.ready.then(reveal);else reveal();
    return()=>{cancelled=true;};
  },[pageId,selected]);
  useEffect(()=>{
    const onPop=()=>{const match=/^\/(?:(?:ar|en)\/)?surah\/(\d+)$/.exec(location.pathname);if(workspace?location.pathname!=='/dev/tadabbur':!match)return;const query=new URLSearchParams(location.search);const s=Number(workspace?query.get('surah'):match![1]),a=Number(query.get('ayah')||1);const target=mushafPageForId(Number(query.get('page')))||mushafPageForVerse(s,a);if(target)navigate(target.id,{surah:s,ayah:a},false);};
    window.addEventListener('popstate',onPop);return()=>window.removeEventListener('popstate',onPop);
  },[]);
  useEffect(()=>{
    const keydown=(event:KeyboardEvent)=>{
      if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||document.querySelector('dialog[open]'))return;
      if(event.target instanceof Element&&event.target.closest('input,select,textarea,[contenteditable="true"]'))return;
      if(workspace&&event.target instanceof Element&&!event.target.closest('[data-testid="mushaf-reader"]'))return;
      if(event.key==='ArrowLeft'){event.preventDefault();if(!atEnd)turnPage(Math.min(604,pageId+(showSpread?2:1)));}
      if(event.key==='ArrowRight'){event.preventDefault();turnPage(Math.max(1,pageId-(showSpread?2:1)));}
      if(event.key==='Escape'&&focused)setFocused(false);
    };
    window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown);
  },[pageId,showSpread,atEnd,focused]);

  useEffect(()=>{
    if(!workspace)return;
    const reference={surah:currentReference.surahId,ayah:currentReference.ayah};
    const url=`/dev/tadabbur?surah=${reference.surah}&ayah=${reference.ayah}`;
    if(location.pathname+location.search!==url)window.history.replaceState(null,'',url);
    onReferenceChange?.(reference);
  },[workspace,currentReference.surahId,currentReference.ayah,onReferenceChange]);

  const matchingSurahs=surahs.filter(s=>`${s.name} ${s.id} ${s.englishName}`.toLocaleLowerCase().includes(search.toLocaleLowerCase().trim()));
  const matchingVerses=textSearch?loadedVerses.filter(v=>v.surah_number===jumpSurah&&v.text_ar.includes(textSearch)).slice(0,30):[];

  const context=selection&&<div className="mushaf-context" role="group" aria-label={t("خيارات الآية المحددة")}><span>{t("سورة")} {tr(surahs[selection.surah_number-1].name)} {t("· الآية")} {n(selection.ayah_number)}</span>{tafsirEnabled&&<button onClick={e=>void openTafsir(e.currentTarget)} aria-haspopup="dialog"><BookOpen size={17}/>{t("التفسير")}</button>}<button className="mushaf-bookmark-toggle" onClick={saveBookmark} aria-pressed={isBookmarked} aria-label={isBookmarked?t("إزالة العلامة المرجعية"):t("حفظ الآية المحددة")}><Bookmark size={17}/></button><button onClick={()=>setSelected(null)} aria-label={t("إلغاء اختيار الآية")}><X size={17}/></button></div>;

  return <section className={`mushaf-reader${focused?' is-focused':''}`} data-testid="mushaf-reader" data-workspace={workspace||undefined} dir={dir} aria-label={published?t("قارئ المصحف"):t("قارئ المصحف المحلي")} style={{'--mushaf-font-size':`${fontSize}px`} as CSSProperties}>
    <div className="mushaf-local-notice"><span className="mushaf-status-dot" aria-hidden="true"/>{published?t("النص من Tanzil · نسخة حرفية مع إسناد المصدر وشروطه"):t("معاينة محلية محمية · النص من المصدر؛ الاعتماد البشري والنشر لم يُنجزا")}</div>
    <header className="mushaf-toolbar" ref={pageTop}>
      <button className="mushaf-surah-trigger" onClick={e=>openDialog(selector.current,e.currentTarget)} aria-haspopup="dialog"><BookOpen size={21}/><span><small>{t("القرآن الكريم")}</small><strong>{t("سورة")} {tr(currentSurah.name)}</strong></span><ChevronDown size={17}/></button>
      <div className="mushaf-location"><span>{t("الجزء")} {n(currentJuz.id)}</span><span>{t("الصفحة")} {n(pageId)} {t("من")} {n(604)}</span></div>
      <div className="mushaf-tools"><button className="mushaf-bookmark-toggle" title={isBookmarked?t("إزالة العلامة المرجعية"):t("حفظ موضع القراءة")} aria-label={isBookmarked?t("إزالة العلامة المرجعية"):t("حفظ موضع القراءة")} aria-pressed={isBookmarked} onClick={saveBookmark}><Bookmark size={20}/></button><button title={focused?t("إنهاء وضع التركيز"):t("وضع القراءة المركّز")} aria-label={focused?t("إنهاء وضع التركيز"):t("وضع القراءة المركّز")} aria-pressed={focused} onClick={()=>setFocused(!focused)}>{focused?<Minimize2 size={20}/>:<Maximize2 size={20}/>}</button><button aria-label={t("إعدادات القراءة والانتقال")} aria-haspopup="dialog" onClick={e=>openDialog(settings.current,e.currentTarget)}><Settings2 size={20}/></button></div>
    </header>
    {bookmark&&<div className="mushaf-saved-position"><button onClick={()=>void navigate(bookmark.page,{surah:bookmark.surah,ayah:bookmark.ayah})}><Bookmark size={16}/>{t("العودة إلى العلامة · الصفحة")} {n(bookmark.page)}</button></div>}
    {resume&&resume.page!==pageId&&<div className="mushaf-resume"><span>{t("آخر موضع محفوظ: الصفحة")} {n(resume.page)}</span><button onClick={()=>{navigate(resume.page,{surah:resume.surah,ayah:resume.ayah});setResume(null);}}>{t("استئناف القراءة")} <ArrowLeft size={15}/></button><button aria-label={t("إخفاء اقتراح الاستئناف")} onClick={()=>setResume(null)}><X size={16}/></button></div>}
    {workspace&&context}
    <div className={`mushaf-desk${renderSpread?' is-spread':''}`} dir="rtl" lang="ar">
      {pages.map(sheet=><article className={`mushaf-sheet${sheet.id===1?' is-opening':''}`} key={sheet.id} aria-label={t("صفحة المصحف {p0}",{p0:arNumber(sheet.id)})} data-mushaf-page={sheet.id} data-page={sheet.id} data-testid="mushaf-page">
        <div className="mushaf-sheet-top"><span>القرآن الكريم</span><span aria-hidden="true">✧</span><span>{arNumber(sheet.id)}</span></div>
        <div className="mushaf-sheet-body">
          {sheet.ranges.map(range=>{
            const s=surahs.find(item=>item.id===range.surahId)!;
            const records=Array.from({length:range.toAyah-range.fromAyah+1},(_,i)=>verseIndex.get(`${range.surahId}:${range.fromAyah+i}`)).filter((v):v is Verse=>!!v);
            return <section className="mushaf-surah-segment" key={range.surahId} aria-label={t("سورة {p0}",{p0:s.name})}>
              {(range.fromAyah===1||sheet.ranges.length===1)&&<div className={`mushaf-surah-heading${range.fromAyah===1?'':' is-continuation'}`}><span aria-hidden="true">❖</span><h1>سورة {s.name}</h1><span aria-hidden="true">❖</span></div>}
              <p className="mushaf-script" lang="ar">
                {records.map(v=><span className={`mushaf-verse${selected?.surah===v.surah_number&&selected.ayah===v.ayah_number?' is-selected':''}`} key={v.id} id={`ayah-${v.surah_number}-${v.ayah_number}`} data-verse-key={`${v.surah_number}:${v.ayah_number}`} data-selected={selected?.surah===v.surah_number&&selected.ayah===v.ayah_number?'true':undefined}><span data-verse-text data-surah={v.surah_number} data-ayah={v.ayah_number}>{v.text_ar}</span>{' '}<button className="mushaf-verse-marker" onClick={()=>setSelected({surah:v.surah_number,ayah:v.ayah_number})} aria-label={t("اختيار الآية {p0} من سورة {p1}",{p0:v.ayah_number,p1:s.name})} aria-pressed={selected?.surah===v.surah_number&&selected.ayah===v.ayah_number}><span>{arNumber(v.ayah_number)}</span></button>{' '}</span>)}
              </p>
            </section>;
          })}
        </div>
        <div className="mushaf-sheet-bottom"><span aria-hidden="true">— ❖ —</span><span>{arNumber(sheet.id)}</span><span aria-hidden="true">— ❖ —</span></div>
      </article>)}
    </div>
    {!workspace&&context}
    <nav className="mushaf-pagination" aria-label={t("التنقل بين صفحات المصحف")}><button onClick={()=>turnPage(Math.max(1,pageId-(showSpread?2:1)))} disabled={pageId===1} aria-label={t("الصفحة السابقة")}><ArrowRight size={21}/><span>{t("السابقة")}</span></button><span aria-live="polite">{n(pageId)}{showSpread?` – ${n(pageId+1)}`:''}<small> / {n(604)}</small></span><button onClick={()=>{if(!atEnd)turnPage(Math.min(604,pageId+(showSpread?2:1)));}} disabled={atEnd} aria-label={t("الصفحة التالية")}><span>{t("التالية")}</span><ArrowLeft size={21}/></button></nav>
    <p className="mushaf-page-note">{t("حدود صفحات المدينة وفق فهرس Tanzil؛ الأسطر متجاوبة وليست نسخة مطبوعة مطابقة. اختر رقم آية لفتح خياراتها.")}</p>
    <p className="mushaf-feedback" role="status">{message && tr(message)}</p>

    <dialog className="mushaf-dialog mushaf-selector" ref={selector} aria-labelledby="mushaf-selector-title" onClose={restoreFocus}>
      <div className="mushaf-dialog-heading"><h2 id="mushaf-selector-title">{t("اختر سورة")}</h2><button aria-label={t("إغلاق فهرس السور")} onClick={()=>selector.current?.close()}><X size={22}/></button></div>
      <label className="mushaf-search"><Search size={19}/><input autoFocus value={search} onChange={e=>setSearch(e.target.value)} placeholder={t("اسم السورة أو رقمها")} aria-label={t("البحث في السور")}/></label>
      <div className="mushaf-surah-list">{matchingSurahs.map(s=><a href={href(`/surah/${s.id}?${published?'':'review=1&'}ayah=1`)} key={s.id} onClick={e=>{e.preventDefault();goVerse(s.id,1);selector.current?.close();}}><span className="mushaf-surah-number">{n(s.id)}</span><span><strong>{t("سورة")} {tr(s.name)}</strong><small>{n(s.verses)} {t("آية ·")} {s.revelation==='meccan'?t("مكية"):t("مدنية")}</small></span><ArrowLeft size={18}/></a>)}{!matchingSurahs.length&&<p>{t("لم نعثر على سورة تطابق البحث.")}</p>}</div>
    </dialog>

    <dialog className="mushaf-dialog mushaf-settings" ref={settings} aria-labelledby="mushaf-settings-title" onClose={restoreFocus}>
      <div className="mushaf-dialog-heading"><h2 id="mushaf-settings-title">{t("إعدادات القراءة والانتقال")}</h2><button aria-label={t("إغلاق إعدادات القراءة")} onClick={()=>settings.current?.close()}><X size={22}/></button></div>
      <label className="mushaf-font-setting">{t("حجم خط المصحف")} <output>{n(fontSize)}</output><input type="range" min="26" max="42" step="1" value={fontSize} onChange={e=>setFontSize(Number(e.target.value))}/></label>
      <label className="mushaf-spread-setting"><input type="checkbox" checked={spread} onChange={e=>setSpread(e.target.checked)}/>{t("عرض صفحتين على الشاشات الواسعة")}<small>{t("يظهر عند عرض ١٠٢٤ بكسل أو أكثر؛ الهاتف يعرض صفحة واحدة.")}</small></label>
      <form className="mushaf-jump" onSubmit={e=>{e.preventDefault();const p=Number(jumpPage);if(mushafPageForId(p)){navigate(p);settings.current?.close();}}}><label>{t("الانتقال إلى صفحة")}<input type="number" min="1" max="604" required value={jumpPage} onChange={e=>setJumpPage(e.target.value)}/></label><button type="submit">{t("انتقل")} <ArrowLeft size={17}/></button></form>
      <form className="mushaf-jump" onSubmit={e=>{e.preventDefault();const a=Number(jumpAyah);if(mushafPageForVerse(jumpSurah,a)){goVerse(jumpSurah,a);settings.current?.close();}}}><label>{t("السورة")}<select aria-label={t("السورة")} value={jumpSurah} onChange={e=>{setJumpSurah(Number(e.target.value));setJumpAyah('1');}}>{surahs.map(s=><option key={s.id} value={s.id}>{n(s.id)} · {tr(s.name)}</option>)}</select></label><label>{t("الآية")}<input type="number" required min="1" max={surahs[jumpSurah-1].verses} value={jumpAyah} onChange={e=>setJumpAyah(e.target.value)}/></label><button type="submit">{t("انتقل")} <ArrowLeft size={17}/></button></form>
      <label className="mushaf-juz-setting">{t("الانتقال إلى جزء")}<select aria-label={t("الانتقال إلى جزء")} defaultValue="" onChange={e=>{const j=juzRegistry.find(item=>item.id===Number(e.target.value));if(j){goVerse(j.start.surahId,j.start.ayah);settings.current?.close();}e.target.value='';}}><option value="" disabled>{t("اختر الجزء")}</option>{juzRegistry.map(j=><option key={j.id} value={j.id}>{t("الجزء")} {n(j.id)}</option>)}</select></label>
      {bookmark&&<button className="mushaf-bookmark-return" onClick={()=>{navigate(bookmark.page,{surah:bookmark.surah,ayah:bookmark.ayah});settings.current?.close();}}><Bookmark size={18}/>{t("العودة إلى العلامة · الصفحة")} {n(bookmark.page)}</button>}
      <details><summary>{t("بحث حرفي في السورة المحددة")}</summary><label>{t("نص البحث")}<input value={textSearch} onChange={e=>setTextSearch(e.target.value)} placeholder={t("مطابقة حرفية، دون تغيير النص")}/></label>{textSearch&&<div className="mushaf-search-results">{matchingVerses.map(v=><button key={v.id} onClick={()=>{goVerse(v.surah_number,v.ayah_number);settings.current?.close();}}>{t("الآية")} {n(v.ayah_number)} <ArrowLeft size={16}/></button>)}{!matchingVerses.length&&<p>{lazyEndpoint&&loadedVerses.length!==6236?t("جارٍ تحميل نص السورة والتحقق منه…"):t("لا توجد مطابقة حرفية في هذه السورة.")}</p>}</div>}</details>
      <details className="mushaf-source"><summary>{t("المصدر والترخيص وحالة المراجعة")}</summary><p>{tr(source.name)} · Uthmani {source.version} · {source.narration}</p><p>{published?t("نسخة حرفية من المصدر بإذن إصدار موثق؛ قرار الإصدار لا يُعد مراجعة علمية جديدة. أرقام سطور المصدر لا تمثل أرقام صفحات المصحف."):t("نسخة حرفية من المصدر في قاعدة مرحلية منفصلة. لا يوجد اعتماد بشري أو تصريح نشر. أرقام سطور المصدر لا تمثل أرقام صفحات المصحف.")}</p><p><a href={source.officialUrl} target="_blank" rel="noreferrer">{t("المصدر الرسمي Tanzil")}</a> · <a href={source.licenseUrl} target="_blank" rel="noreferrer">{t("شروط الترخيص")}</a></p><p>{source.license}</p><small>SHA-256</small><code dir="ltr">{source.sha256}</code><pre dir="ltr">{copyright}</pre></details>
    </dialog>

    <dialog className="mushaf-dialog mushaf-tafsir" ref={tafsir} aria-labelledby="mushaf-tafsir-title" onClose={closeTafsir}>
      <div className="mushaf-dialog-heading"><h2 id="mushaf-tafsir-title">{locale==='ar'?'التفسير الميسّر':'Tafsir Al-Muyassar'}</h2><button aria-label={t("إغلاق التفسير")} onClick={()=>tafsir.current?.close()}><X size={22}/></button></div>
      <p className="mushaf-tafsir-reference">{selection?tr(surahs[selection.surah_number-1].name):''} · {t("الآية")} {selection?n(selection.ayah_number):''}</p>
      <div className="mushaf-tafsir-state" aria-live="polite">
        {tafsirMode==='external'?<p>{locale==='ar'?'اقرأ تفسير هذه الآية لدى المصدر.':'Read this Ayah’s Tafsir at the source.'} {selection&&<a href={externalMuyassarLink(selection.surah_number,selection.ayah_number)} target="_blank" rel="noopener noreferrer">{locale==='ar'?'فتح QuranEnc':'Open QuranEnc'} ↗</a>}</p>:
        tafsirState==='ready'&&(quranencEntry||tafsirEntry)?<>
          <p className="mushaf-tafsir-text" data-testid="muyassar-text" lang="ar" dir="rtl">{tafsirMode==='legacy-preview'&&tafsirEntry?tafsirEntry.segments.map((part,i)=><span key={i} data-quotation={part.kind==='quotation'?true:undefined}>{part.text}</span>):quranencEntry?.text}</p>
          {tafsirMode!=='legacy-preview'&&quranencEntry?.footnotes&&<p className="mushaf-tafsir-footnotes" lang="ar" dir="rtl">{quranencEntry.footnotes}</p>}
        </>:<><h3>{tafsirState==='loading'?t("جارٍ تحميل التفسير"):t("التفسير غير متاح حاليًا")}</h3><p>{tafsirState==='loading'?t("نتحقق من المصدر ومرجع الآية."):t("تعذر تحميل التفسير أو التحقق من سلامة مصدره؛ لم نعرض نصًا بديلًا.")}</p></>}
      </div>
      <details className="mushaf-tafsir-documentation" key={selection?selection.surah_number+':'+selection.ayah_number:'none'}>
        <summary>{locale==='ar'?'المصدر والتوثيق':'Source & documentation'}</summary>
        <div>
          {tafsirMode==='legacy-preview'?<>
            <p>{t("المصدر: حزمة التفسير الميسر المقدمة من المالك · الإصدار")} {tafsirEntry?.version} {t("حسب read.me · الصفحة")} {tafsirEntry?n(tafsirEntry.sourcePage):''}</p>
            <p>{t("مراجعة محلية معلّقة · لا يوجد اعتماد بشري أو تصريح نشر")}</p>
          </>:<>
            <p>{locale==='ar'?'المصدر: QuranEnc.com؛ يُنسب نشر التفسير في فهرس المصدر إلى مجمع الملك فهد لطباعة المصحف الشريف.':'Source: QuranEnc.com; its catalogue attributes publication of the Tafsir to the King Fahd Quran Printing Complex.'}</p>
            <p>{locale==='ar'?'الإصدار المعلن في الفهرس: 1.0.0. هذا الرقم غير مثبت لإصدار API المستخدم؛ إصدار API غير معلن.':'Catalogue edition: 1.0.0. This version is not verified for the API edition used here; the API does not report its edition.'}</p>
            <p>{locale==='ar'?'حقوق إعادة نشر النسخة المستخدمة للعامة لم تُحسم. النص المحلي قيد المراجعة وغير معتمد؛ لا تتضمن النسخة العامة هذا النص.':'Public redistribution rights for this edition remain unresolved. The local text is pending review and unapproved; it is excluded from the public package.'}</p>
            <p>{locale==='ar'?'تتضمن شروط المصدر: الحفاظ على النص دون تغيير، ونسبة المصدر وQuranEnc، وذكر الإصدار، وإبقاء بيانات التوثيق، والإبلاغ عن الملاحظات، ومتابعة تحديثات المصدر، وتجنب الإعلانات غير المناسبة.':'Source terms include preserving the text, crediting the publisher and QuranEnc, stating the edition, retaining documentation, reporting observations, following source updates and avoiding inappropriate advertising.'}</p>
            {selection&&<p><a href={externalMuyassarLink(selection.surah_number,selection.ayah_number)} target="_blank" rel="noopener noreferrer">{locale==='ar'?'رابط الآية الأصلي على QuranEnc':'Original Ayah on QuranEnc'} ↗</a></p>}
            <p><a href="https://quranenc.com/ar/home" target="_blank" rel="noopener noreferrer">{locale==='ar'?'شروط إعادة النشر لدى المصدر':'Source republication terms'} ↗</a></p>
          </>}
          {selection&&<p>{t("مرجع النص:")} {tr(source.name)} {source.version} {t("· السطر")} {n(selection.page_number)} {t("من ملف المصدر.")}</p>}
        </div>
      </details>
      <button className="mushaf-return-reading" onClick={()=>tafsir.current?.close()}><Check size={18}/>{t("العودة إلى القراءة")}</button>
    </dialog>
  </section>;
}
