import {test,expect} from '@playwright/test';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const out='artifacts/production-release/bilingual/screenshots';mkdirSync(out,{recursive:true});
const arabicOutsideReader=()=>{
 const found:string[]=[];const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node:Node|null;
 while((node=walker.nextNode())){const p=node.parentElement,text=node.textContent?.trim()??'';if(p&&!p.closest('script,style,.mushaf-sheet,.language-switch,[lang="ar"],.mushaf-source pre')&&/[\u0600-\u06ff]/.test(text))found.push(text);}
 for(const e of document.querySelectorAll('[aria-label],[title],[placeholder]')){if(e.closest('.language-switch'))continue;for(const name of ['aria-label','title','placeholder']){const s=e.getAttribute(name);if(s&&/[\u0600-\u06ff]/.test(s))found.push(name+':'+s);}}
 return [...new Set(found)];
};
test('all bilingual public destinations and prefixed private gates in the extracted release',async({request})=>{
 test.setTimeout(180000);const results=[];
 for(const locale of ['ar','en'])for(const path of ['','/sources','/support','/knowledge','/world/mosque?view=2d',...Array.from({length:114},(_,i)=>'/surah/'+(i+1)),...Array.from({length:30},(_,i)=>'/world/juz/'+(i+1)+'?view=2d'),...[1,2,3,18,55].map(id=>'/world/surah/'+id+'?view=2d')]){
  const url='/'+locale+path,r=await request.get(url),html=await r.text();expect(r.status(),url).toBe(200);expect(html,url).toContain(`<html lang="${locale}" dir="${locale==='ar'?'rtl':'ltr'}"`);expect(html).not.toContain('NEXT_HTTP_ERROR_FALLBACK');results.push({url,status:r.status(),bytes:Buffer.byteLength(html)});
 }
 for(const prefix of ['','/ar','/en'])for(const p of ['/dev/tadabbur','/dev/visual-tadabbur?author=1','/api/local-review/tafsir?review=1&surah=1&ayah=1','/api/support/orders','/surah/1?review=1','/.env.local','/artifacts/quran-foundation/current.json','/release-content/quran.json'])expect((await request.get(prefix+p)).status(),prefix+p).toBe(404);
 for(const p of ['/fr/surah/1','/en/world/juz/31','/en/world/surah/4','/en/en/surah/1'])expect((await request.get(p)).status(),p).toBe(404);
 const missing=await request.get('/en/not-a-real-page');expect(missing.status()).toBe(404);expect(await missing.text()).toContain('Page not found');
 const forged=await request.get('/ar/sources',{headers:{'x-qv-locale':'en','x-qv-pathname':'/en/sources'}});expect(await forged.text()).toContain('<html lang="ar" dir="rtl"');expect(forged.headers()['x-frame-options']).toBe('DENY');expect(forged.headers()['content-security-policy']).toContain("connect-src 'self'");
 expect((await request.get('/en/world/surah/4',{headers:{'x-qv-pathname':'/en/world/surah/1'}})).status()).toBe(404);
 const response=await request.get('/api/reader/corpus'),data=await response.json();expect(data.verses).toHaveLength(6236);
 const rows=readFileSync('release-input/tanzil-uthmani-v1.1.txt','utf8').split('\n').filter(s=>/^\d+\|/.test(s)).map(s=>{const [a,b,...text]=s.split('|');return[Number(a),Number(b),text.join('|')];});expect(data.verses.map((v:any)=>[v.surah_number,v.ayah_number,v.text_ar])).toEqual(rows);
 writeFileSync('artifacts/production-release/bilingual/routes.json',JSON.stringify(results,null,2));
});
test('English homepage, Sources, support and all five worlds have no untranslated interface copy',async({page})=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});await page.emulateMedia({reducedMotion:'reduce'});
 for(const path of ['/en','/en/sources','/en/support','/en/knowledge',...[1,2,3,18,55].map(id=>'/en/world/surah/'+id+'?view=2d'),'/en/world/mosque?view=2d','/en/world/juz/30?view=2d']){
  await page.goto(path);await expect(page.locator('html')).toHaveAttribute('lang','en');expect(await page.evaluate(arabicOutsideReader),path).toEqual([]);
 }
 expect(errors).toEqual([]);
});
for(const width of [1440,768,390,320])test(`bilingual responsive reading and navigation ${width}`,async({page,baseURL})=>{
 test.setTimeout(120000);const errors:string[]=[],external:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(baseURL!))external.push(r.url());});await page.setViewportSize({width,height:width===768?1024:width===1440?900:844});await page.emulateMedia({reducedMotion:'reduce'});
 for(const locale of ['ar','en']){
  await page.goto('/'+locale);await expect(page.locator('.home-hero')).toBeVisible();await page.locator('.language-switch').focus();await expect(page.locator('.language-switch')).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const controls=await page.locator('.brand-row').evaluate(el=>{const a=el.querySelector('.language-switch')!.getBoundingClientRect(),b=el.querySelector('.mobile-menu-button')!.getBoundingClientRect();return !b.width||a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top;});expect(controls).toBe(true);
  await expect(page.locator('.home-hero')).toHaveAttribute('data-portal-ready','true',{timeout:30000});await page.screenshot({path:`${out}/home-${locale}-${width}.png`});
  await page.goto('/'+locale+'/surah/2?ayah=255&page=42#ayah-2-255');await expect(page.getByTestId('mushaf-page').first()).toHaveAttribute('data-page','42');expect(await page.locator('.mushaf-desk').getAttribute('dir')).toBe('rtl');await expect(page.locator('.mushaf-script').first()).toHaveAttribute('lang','ar');
  const text=await page.locator('[data-verse-text][data-surah="2"][data-ayah="255"]').textContent();expect(text).toContain('ٱللَّهُ');
  if(locale==='en')expect(await page.evaluate(arabicOutsideReader)).toEqual([]);
  const settings=page.getByRole('button',{name:locale==='en'?'Reading & navigation settings':'إعدادات القراءة والانتقال',exact:true});await settings.click();await expect(page.locator('.mushaf-settings')).toBeVisible();await page.keyboard.press('Escape');await expect(settings).toBeFocused();
  if(await page.locator('.mushaf-tools .mushaf-bookmark-toggle').getAttribute('aria-pressed')!=='true')await page.locator('.mushaf-tools .mushaf-bookmark-toggle').click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('quranverse.reader-bookmark.v1')!).page)).toBe(42);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`${out}/reader-${locale}-${width}.png`});
  await page.getByRole('button',{name:locale==='en'?'Next page':'الصفحة التالية',exact:true}).click();await expect(page.getByTestId('mushaf-page').first()).toHaveAttribute('data-page',width>=1024?'44':'43');await expect(page).toHaveURL(new RegExp('/'+locale+'/surah/'));
  await page.goto('/'+locale+'/world/mosque?view=2d');await expect(page.getByTestId('realm-mode')).toHaveAttribute('data-mode','2d');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await page.locator('.brand-row').evaluate(el=>{const a=el.querySelector('.language-switch')!.getBoundingClientRect(),b=el.querySelector('.brand')!.getBoundingClientRect();return a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top;})).toBe(true);await page.screenshot({path:`${out}/mosque-${locale}-${width}.png`});
 }
 expect(errors).toEqual([]);expect(external).toEqual([]);
});
test('language changes preserve reading query, hash, filters and world selection; legacy paths stay Arabic',async({page})=>{
 await page.goto('/en');await page.getByRole('textbox',{name:'Find a Surah'}).fill('Baqarah');await page.locator('.language-switch').click();await expect(page.getByRole('textbox',{name:'ابحث عن سورة'})).toHaveValue('Baqarah');await expect(page.locator('.surah-card')).toHaveCount(1);
 await page.goto('/en/surah/3?ayah=190&page=75#ayah-3-190');await page.locator('.language-switch').click();await expect(page).toHaveURL(/\/ar\/surah\/3\?ayah=190&page=75#ayah-3-190/);await expect(page.locator('html')).toHaveAttribute('lang','ar');await expect(page.getByTestId('mushaf-page').first()).toHaveAttribute('data-page','75');await page.locator('.language-switch').click();await expect(page.locator('html')).toHaveAttribute('lang','en');
 await page.goto('/surah/1');await expect(page.locator('html')).toHaveAttribute('lang','ar');
 await page.goto('/en/world/surah/2?from=juz&juz=3&view=2d');await page.locator('[data-station-direction="next"]').click();const selection=await page.getByTestId('station-navigation').getAttribute('data-selected-id');await page.locator('.language-switch').click();await expect(page).toHaveURL(/\/ar\/world\/surah\/2\?from=juz&juz=3&view=2d/);await expect(page.getByTestId('station-navigation')).toHaveAttribute('data-selected-id',selection!);await expect(page.getByTestId('realm-mode')).toHaveAttribute('data-mode','2d');
});
test('English 3D labels, rendering and context-loss fallback',async({page})=>{
 test.setTimeout(90000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});await page.setViewportSize({width:1440,height:900});await page.goto('/en/world/surah/18');await expect(page.locator('canvas[data-webgl-ready="true"]')).toBeVisible({timeout:45000});await expect(page.locator('[data-realm-label]')).toContainText('Rock threshold');expect(await page.evaluate(arabicOutsideReader)).toEqual([]);await page.screenshot({path:`${out}/world-en-3d.png`});
 await page.locator('[data-station-direction="next"]').click();await expect(page.locator('[data-realm-label]')).toContainText('Layered passage');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(page.getByText('Reduced motion is enabled; camera transitions are immediate.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Zoom in',exact:true}).click();
 // Wait for the requested camera command to be drawn before measuring its pose.
 await expect.poll(()=>page.evaluate(()=>document.querySelector<HTMLCanvasElement>('canvas')?.dataset.commandSeq===document.querySelector<HTMLElement>('[data-testid="realm-viewport"]')?.dataset.commandSeq)).toBe(true);
 await expect(page.locator('canvas')).toHaveAttribute('data-camera-transition','idle');const camera=await page.locator('canvas').getAttribute('data-camera-position');
 await page.locator('.language-switch').click();await expect(page).toHaveURL(/\/ar\/world\/surah\/18$/);await expect(page.locator('canvas[data-webgl-ready="true"]')).toBeVisible({timeout:30000});await expect(page.locator('[data-realm-label]')).toContainText('الممر المتدرج');const after=JSON.parse((await page.locator('canvas').getAttribute('data-camera-position'))!);const before=JSON.parse(camera!);expect(Math.hypot(...after.map((v:number,i:number)=>v-before[i]))).toBeLessThan(0.1);
 await page.waitForTimeout(600);const start=Number(await page.locator('canvas').getAttribute('data-frames'));await page.waitForTimeout(600);const end=Number(await page.locator('canvas').getAttribute('data-frames'));expect(end-start).toBeLessThanOrEqual(1);writeFileSync('artifacts/production-release/bilingual/idle-render.json',JSON.stringify({renderer:'Chromium SwiftShader',durationMs:600,additionalFrames:end-start,drawCalls:await page.locator('canvas').getAttribute('data-draw-calls'),triangles:await page.locator('canvas').getAttribute('data-triangles')},null,2));
 await page.evaluate(()=>{const canvas=document.querySelector('canvas')!;canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));});await expect(page.getByTestId('realm-mode')).toHaveAttribute('data-mode','2d');await expect(page.getByTestId('realm-flat-map')).toBeVisible();await expect(page.locator('canvas')).toHaveCount(0);expect(errors).toEqual([]);
});
for(const width of [1440,390])test(`real mosque → Juz → world → Reader journey in both languages ${width}`,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});
 for(const locale of ['ar','en']){
  await page.goto(`/${locale}/world/mosque?view=2d`);await page.getByTestId('enter-destination').click();await expect(page).toHaveURL(new RegExp('/'+locale+'/world/juz/1\\?view=2d'));
  await page.getByTestId('enter-destination').click();await expect(page).toHaveURL(new RegExp('/'+locale+'/world/surah/1'));
  await page.locator('[data-station-direction="next"]').click();await page.getByTestId('return-hub').click();await expect(page).toHaveURL(new RegExp('/'+locale+'/world/juz/1'));
  await page.locator('.exploration-read').click();await expect(page.getByTestId('mushaf-reader')).toBeVisible();await expect(page).toHaveURL(new RegExp('/'+locale+'/surah/1'));
 }
});

for(const locale of ['ar','en'])for(const width of [1440,390])test(`current release Reader and external support contract ${locale} ${width}`,async({page,context})=>{
 await page.setViewportSize({width,height:900});await page.goto(`/${locale}/surah/2?ayah=255`);
 const sheets=page.getByTestId('mushaf-page').filter({visible:true});await expect(sheets).toHaveCount(width===1440?2:1);
 expect(await page.locator('.mushaf-script').first().evaluate(e=>getComputedStyle(e).fontSize)).toBe('30px');
 const tafsir=page.getByRole('button',{name:locale==='ar'?'التفسير':'Tafsir',exact:true});await tafsir.click();
 const dialog=page.locator('.mushaf-tafsir');await expect(dialog).toBeVisible();await expect(dialog.getByTestId('muyassar-text')).toHaveCount(0);
 await expect(dialog.locator('a').first()).toHaveAttribute('href','https://quranenc.com/ar/browse/arabic_moyassar/2/255');await page.keyboard.press('Escape');
 const bookmark=page.locator('.mushaf-tools .mushaf-bookmark-toggle');await bookmark.click();await expect(bookmark).toHaveAttribute('aria-pressed','true');await page.reload();await expect(bookmark).toHaveAttribute('aria-pressed','true');
 // Finish the reload's font-dependent Ayah reveal before measuring page-turn stability.
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
 const nav=page.locator('.mushaf-pagination'),start=await nav.boundingBox(),step=width===1440?2:1;
 for(const direction of [1,-1])for(let i=1;i<=10;i++){
  const scroll=await page.evaluate(()=>scrollY);await nav.getByRole('button').nth(direction===1?1:0).click();await expect(sheets.first()).toHaveAttribute('data-page',String(42+(direction===1?i:10-i)*step));
  expect(Math.abs((await nav.boundingBox())!.y-start!.y)).toBeLessThan(2);const after=await page.evaluate(()=>({y:scrollY,max:document.documentElement.scrollHeight-innerHeight}));expect(Math.abs(after.y-Math.min(scroll,after.max))).toBeLessThanOrEqual(2);
 }
 await page.goto(`/${locale}/surah/1`);await page.locator('.mushaf-saved-position button').click();await expect(sheets.first()).toHaveAttribute('data-page','42');await bookmark.click();await expect(bookmark).toHaveAttribute('aria-pressed','false');expect(await page.evaluate(()=>localStorage.getItem('quranverse.reader-bookmark.v1'))).toBeNull();
 await page.getByRole('button',{name:locale==='ar'?'إعدادات القراءة والانتقال':'Reading & navigation settings',exact:true}).click();await page.getByRole('slider').fill('36');await page.getByRole('checkbox').uncheck();await page.keyboard.press('Escape');await page.reload();await expect(sheets).toHaveCount(1);await expect.poll(()=>page.locator('.mushaf-script').first().evaluate(e=>getComputedStyle(e).fontSize)).toBe('36px');
 await page.goto('/'+locale);await expect(page.locator('.home-motion-credit')).toHaveCount(0);await expect(page.locator('.home-ui-attribution a')).toHaveAttribute('href','https://skiper-ui.com');await expect(page.locator('.home-source-note p')).toContainText(locale==='ar'?'التفسير الميسّر متاح حاليًا في المعاينة المحلية':'Tafsir Al-Muyassar is available in the local preview');
 await page.goto('/'+locale+'/support?url=https://example.com');const link=page.locator('[data-support-status="external-link"]').getByRole('link',{name:locale==='ar'?'ادعم QuranVerse':'Support QuranVerse'});await expect(link).toHaveAttribute('href','https://ko-fi.com/quranverse');await expect(link).toHaveAttribute('rel','noopener noreferrer');await expect(page.locator('iframe,script[src*="paypal"],input[autocomplete="cc-number"]')).toHaveCount(0);await link.focus();await expect(link).toBeFocused();
 // Verify a safe new-tab destination without contacting a financial provider.
 await context.route('https://ko-fi.com/**',r=>r.fulfill({contentType:'text/html',body:'<title>External navigation test</title>'}));const next=context.waitForEvent('page');await link.press('Enter');const popup=await next;await popup.waitForLoadState();expect(popup.url()).toBe('https://ko-fi.com/quranverse');expect(await popup.evaluate(()=>opener===null)).toBe(true);await popup.close();
});
