import NextAuth from 'next-auth';
import { authConfig } from '@/lib/auth.config';
import { NextResponse } from 'next/server';

const { auth } = NextAuth(authConfig);

const PUBLIC = ['/', '/login', '/register', '/forgot', '/reset', '/api/auth'];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(p + '/'))) return;
  if (pathname.startsWith('/_next') || pathname.startsWith('/uploads')) return;
  if (!req.auth) {
    const url = new URL('/login', req.url);
    url.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(url);
  }

  const rolGlobal = (req.auth as { user?: { rolGlobal?: string } })?.user?.rolGlobal;
  const isSuperAdmin = rolGlobal === 'SUPERADMIN';
  const isAdminFincas = rolGlobal === 'ADMIN_FINCAS';
  const isAdmin = isAdminFincas || isSuperAdmin;

  // SUPERADMIN: forzar a /superadmin
  if (isSuperAdmin && (pathname === '/dashboard' || pathname === '/admin' || pathname === '/')) {
    return NextResponse.redirect(new URL('/superadmin', req.url));
  }
  // ADMIN_FINCAS: forzar a /admin si va a /dashboard o /superadmin
  if (isAdminFincas && (pathname === '/dashboard' || pathname.startsWith('/superadmin'))) {
    return NextResponse.redirect(new URL('/admin', req.url));
  }
  // Usuario normal sin acceso a zonas admin
  if (!isAdmin && (pathname.startsWith('/admin') || pathname.startsWith('/superadmin'))) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|uploads/).*)'],
};
