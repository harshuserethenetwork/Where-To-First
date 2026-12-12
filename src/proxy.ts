import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from '@/auth.config';

const { auth } = NextAuth(authConfig);

export default auth((request) => {
  if (request.auth) {
    return NextResponse.next();
  }

  const loginUrl = new URL('/login', request.nextUrl);
  loginUrl.searchParams.set(
    'callbackUrl',
    `${request.nextUrl.pathname}${request.nextUrl.search}`
  );

  return NextResponse.redirect(loginUrl);
});

export const config = {
  matcher: ['/', '/trips', '/trips/:path*'],
};
