import test from 'node:test';
import assert from 'node:assert/strict';
import {kofiSupportCopy,kofiEmbedDestination,kofiDestination} from '../src/lib/kofi-support.ts';
test('external support destination cannot be overridden by environment',()=>{
 const original=process.env.QURANVERSE_KOFI_PREVIEW;process.env.QURANVERSE_KOFI_PREVIEW='local-review';
 try{assert.equal(kofiDestination,'https://ko-fi.com/quranverse');}finally{if(original===undefined)delete process.env.QURANVERSE_KOFI_PREVIEW;else process.env.QURANVERSE_KOFI_PREVIEW=original;}
});
test('both languages disclose one-time and recurring options, with an immutable provider destination',()=>{
 assert.equal(new URL(kofiEmbedDestination).searchParams.has('preview'),false);assert.equal(kofiDestination,'https://ko-fi.com/quranverse');
 for(const lang of ['ar','en'] as const){const copy=kofiSupportCopy(lang);assert.ok(copy.promise&&copy.management&&copy.policy);assert.notEqual(copy.oneTime,copy.monthly);assert.ok(copy.benefits&&copy.unavailable);}
});
