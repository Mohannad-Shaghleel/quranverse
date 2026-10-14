import {defineConfig} from '@playwright/test';
export default defineConfig({
 // Shared Ubuntu runners need bounded navigation waits and enough time for the
 // complete Reader/bookmark journey. Assertions and zero-retry policy stay intact.
 testDir:'../tests/e2e',testMatch:/(?:bilingual|seo)\.spec\.ts/,workers:1,retries:0,
 timeout:120000,expect:{timeout:20000},globalTimeout:1200000,
 reporter:[['list']],outputDir:'../artifacts/ci/browser-output',
 use:{baseURL:'http://127.0.0.1:3014',headless:true,launchOptions:{args:['--use-angle=swiftshader']},video:'off',screenshot:'off',trace:'off'},
 webServer:{command:'node scripts/ci/start-preview.mjs',cwd:process.cwd(),url:'http://127.0.0.1:3014/ar',reuseExistingServer:false,timeout:45000},
});
