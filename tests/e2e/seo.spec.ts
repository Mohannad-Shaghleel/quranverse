import {test,expect} from '@playwright/test';
import {surahs} from '../../src/lib/surahs';
test('all 228 Surah responses have localized unique metadata and real SSR Quran content',async({request})=>{
 test.setTimeout(180000);const titles=new Set(),descriptions=new Set();
 for(const locale of ['ar','en'])for(const s of surahs){
  const r=await request.get(`/${locale}/surah/${s.id}`);expect(r.status()).toBe(200);const html=await r.text();
  const title=/<title>([^<]+)<\/title>/.exec(html)?.[1],description=/<meta name="description" content="([^"]+)"/.exec(html)?.[1];expect(title).toBeTruthy();expect(description).toBeTruthy();expect(titles.has(title)).toBe(false);expect(descriptions.has(description)).toBe(false);titles.add(title);descriptions.add(description);
  expect(html).toContain('data-verse-text');expect(html).toContain('class="mushaf-script"');expect(html).toContain('<h1>');expect(html).toContain('tanzil.net');expect(html).toContain('noindex');expect(r.headers()['x-robots-tag']).toContain('noindex');expect(html).not.toContain('data-testid="muyassar-text"');
 }expect(titles.size).toBe(228);expect(descriptions.size).toBe(228);
});
test('prelaunch discovery gates and invalid aliases stay closed',async({request})=>{
 const robots=await request.get('/robots.txt');expect(robots.status()).toBe(200);expect(await robots.text()).toContain('Disallow: /');expect(await robots.text()).not.toContain('Sitemap:');
 const sitemap=await request.get('/sitemap.xml');expect(sitemap.status()).toBe(200);expect(await sitemap.text()).not.toContain('<loc>');
 for(const path of ['/ar/surah/0','/en/surah/115','/ar/surah/02','/ar/dev/tadabbur','/api/local-review/quranenc-muyassar?review=1&surah=1&ayah=1','/api/support/config','/artifacts/muyassar-restoration/dataset.json'])expect((await request.get(path)).status()).toBe(404);
 const slash=await request.get('/ar/surah/2/',{maxRedirects:0});expect([307,308]).toContain(slash.status());expect(slash.headers().location).toMatch(/\/ar\/surah\/2$/);
});
test('core content, Atlas links and source notices remain readable without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false,baseURL});const page=await context.newPage();
 for(const locale of ['ar','en']){await page.goto('/'+locale);await expect(page.locator('h1')).toBeVisible();await expect(page.locator('#atlas .surah-card')).toHaveCount(114);await page.goto('/'+locale+'/surah/2?ayah=255');await expect(page.locator('[data-verse-key="2:255"]')).toBeVisible();await expect(page.locator('.mushaf-source a').first()).toHaveAttribute('href',/tanzil.net/);await page.goto('/'+locale+'/sources');await expect(page.locator('.current-source-grid')).toContainText('QuranEnc');await expect(page.locator('.current-source-grid')).not.toContainText('CSV');}
 await context.close();
});
for(const locale of ['ar','en'])test(`source attribution and unchanged support are accessible ${locale}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(`/${locale}/sources`);const details=page.locator('.current-source-grid article').nth(1).locator('details');await details.locator('summary').focus();await page.keyboard.press('Enter');await expect(details).toHaveAttribute('open','');await expect(details).toContainText('V1.0.0');await expect(details).toContainText('2026-10-14');await expect(details.locator('a')).toHaveCount(2);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto(`/${locale}/support`);await expect(page.locator('[data-support-status="external-link"] a').first()).toHaveAttribute('href','https://ko-fi.com/quranverse');await expect(page.locator('iframe,script[src*="paypal"]')).toHaveCount(0);
});
