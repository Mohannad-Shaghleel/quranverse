import type { NextConfig } from 'next';
import {canIndex} from './src/lib/seo';
import {publicSiteOrigin} from './src/lib/release-mode';
const indexingApproved=process.env.QURANVERSE_RELEASE_MODE==='public'&&process.env.QURANVERSE_INDEXING_APPROVAL==='owner-approved-launch';
if(indexingApproved&&!canIndex({origin:publicSiteOrigin(),indexingApproved:true}))throw Error('APPROVED_HTTPS_ORIGIN_REQUIRED_FOR_INDEXING');
const config: NextConfig = {
  output: 'standalone',
  turbopack: { root: process.cwd(), resolveAlias: {'@support-checkout':process.env.QURANVERSE_RELEASE_MODE==='public'?'./src/components/support/disabled-checkout.tsx':'./src/components/support/sandbox-checkout.tsx'} },
  outputFileTracingRoot: process.cwd(),
  env: { QURANVERSE_RELEASE_MODE: process.env.QURANVERSE_RELEASE_MODE === 'public' ? 'public' : 'local',QURANVERSE_INDEXING_APPROVAL:indexingApproved?'owner-approved-launch':'' },
  outputFileTracingExcludes: { '/**/*': ['.env*','.payments/**','artifacts/**','preview-data/**','.safety-backups/**','database/backups/**','database/*.sqlite*','**/*.pdf','.tools/**','.browsers/**','docs/**','tests/**','skills/**','release-content/**'] },
  poweredByHeader: false,
  serverExternalPackages: ['node:sqlite'],
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        ...(!indexingApproved?[{key:'X-Robots-Tag',value:'noindex, nofollow'}]:[]),
        { key: 'Content-Security-Policy', value: process.env.QURANVERSE_RELEASE_MODE==='public' ? "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; media-src 'self' blob:; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" : "frame-ancestors 'none'" },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }];
  },
};
export default config;
