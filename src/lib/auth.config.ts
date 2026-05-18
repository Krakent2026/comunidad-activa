import type { NextAuthConfig } from 'next-auth';

/**
 * Configuración mínima compatible con Edge Runtime (sin bcrypt).
 * Se usa en `middleware.ts`. La configuración completa (con providers que
 * usan APIs de Node como bcrypt) está en `auth.ts`.
 */
export const authConfig = {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  trustHost: process.env.AUTH_TRUST_HOST === 'true' || process.env.VERCEL === '1',
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.uid = (user as { id: string }).id;
        token.rolGlobal = (user as { rolGlobal: string }).rolGlobal;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.uid ?? '');
        session.user.rolGlobal = String(token.rolGlobal ?? 'USUARIO');
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
