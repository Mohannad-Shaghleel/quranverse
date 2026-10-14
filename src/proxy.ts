import {NextResponse,type NextRequest} from 'next/server';
import {isLocale} from './lib/i18n/routing';
export function proxy(request:NextRequest){
 const url=request.nextUrl.clone(),parts=url.pathname.split('/'),prefix=parts[1];
 const locale=isLocale(prefix)?prefix:'ar';
 const requestHeaders=new Headers(request.headers);
 // Discard caller-supplied locale/context; only the URL chooses interface language.
 requestHeaders.set('x-qv-locale',locale);requestHeaders.set('x-qv-pathname',url.pathname);
 requestHeaders.set('x-qv-search',url.search);
 // Native locale routes contain PUBLIC pages only. Never rewrite a locale URL
 // into an unprefixed private/API route. The locale layout checks availability.
 return NextResponse.next({request:{headers:requestHeaders}});
}
export const config={matcher:['/((?!_next/static|_next/image|fonts/|brand/|images/|favicon.ico|icon.svg).*)']};
