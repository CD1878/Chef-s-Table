import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect /manager routes (except /manager/login)
  if (pathname.startsWith('/manager') && !pathname.startsWith('/manager/login')) {
    const authCookie = request.cookies.get('chef_manager_session');
    if (!authCookie || authCookie.value !== 'authenticated') {
      const loginUrl = new URL('/manager/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  // If already logged in and visiting /manager/login, redirect to /manager
  if (pathname === '/manager/login') {
    const authCookie = request.cookies.get('chef_manager_session');
    if (authCookie && authCookie.value === 'authenticated') {
      const managerUrl = new URL('/manager', request.url);
      return NextResponse.redirect(managerUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/manager/:path*'],
};
