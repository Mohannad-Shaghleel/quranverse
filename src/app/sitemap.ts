import type {MetadataRoute} from 'next';
import {buildSitemap} from '@/lib/seo';
// No invented production domain. robots/noindex remain closed before launch approval.
export const dynamic='force-dynamic';
export default function sitemap():MetadataRoute.Sitemap{return buildSitemap();}
