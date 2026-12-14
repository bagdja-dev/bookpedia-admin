import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/') {
    const locale = request.cookies.get('bagdja_bookpedia_locale')?.value;
    return NextResponse.redirect(new URL(locale === 'en' ? '/en' : '/id', request.url));
  }

  if (pathname === '/en' || pathname === '/id') {
    const locale = pathname.slice(1);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-bagdja-bookpedia-locale', locale);
    const response = NextResponse.rewrite(new URL('/', request.url), {
      request: { headers: requestHeaders },
    });
    response.cookies.set('bagdja_bookpedia_locale', locale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/en', '/id'],
};

export default proxy;
