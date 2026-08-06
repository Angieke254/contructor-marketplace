import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { Role } from "@prisma/client";
// Import the Edge-safe singleton only. The full `@/lib/db` re-exports
// `cache`-wrapped read helpers from `react`, which the Edge runtime
// doesn't ship — pulling it in here breaks the middleware bundle.
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/lib/validation/auth";

// Module augmentation: add role + id to session.user with full type-safety.
// `role` is nullable because OAuth users land in our DB before they
// pick CLIENT vs CONTRACTOR on /onboarding.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role | null;
    } & DefaultSession["user"];
  }
  interface User {
    role: Role | null;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: Role | null;
  }
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    // Only register Google when both env vars are set. Keeps `next build`
    // happy in CI environments that don't have Google credentials.
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            // First-time Google users get role=CLIENT by default. We
            // don't carry the user's google profile picture over to
            // avoid storing third-party avatars on our DB.
            allowDangerousEmailAccountLinking: false,
          }),
        ]
      : []),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
          select: {
            id: true,
            email: true,
            name: true,
            passwordHash: true,
            role: true,
            suspended: true,
          },
        });
        if (!user) return null;
        // Suspended accounts are blocked at the login boundary. Their
        // existing JWTs keep working for the rest of their TTL — the
        // (app) route group's layout re-checks User.suspended on every
        // render and bounces suspended users out.
        if (user.suspended) return null;

        const ok = await verifyPassword(parsed.data.password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      // First sign-in: copy id + role from the freshly-returned user.
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      // Post-onboarding refresh: NextAuth calls update() which fires
      // the jwt callback with trigger="update". Re-read role from DB
      // so the middleware stops redirecting the user to /onboarding.
      if (trigger === "update" && token.id) {
        const fresh = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { role: true, suspended: true },
        });
        if (fresh) {
          token.role = fresh.role;
          // If an admin suspended the user mid-session, kick them out.
          if (fresh.suspended) {
            return null as never;
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.id) session.user.id = token.id;
      // Explicitly check `!== undefined` so a null role (OAuth user
      // mid-onboarding) is propagated to the session, not dropped.
      if (token.role !== undefined) session.user.role = token.role;
      return session;
    },
  },
});

// Notes on the Google provider:
// - The PrismaAdapter creates the User row from the OAuth profile. Our
//   User.role column is nullable (no default) so first-time Google
//   sign-in lands with role=null, and middleware redirects them to
//   /onboarding to pick CLIENT vs CONTRACTOR before they can do
//   anything in the app. We don't try to mutate role in a signIn
//   event — the only place we ever write role is /api/onboarding, on
//   explicit user action.
// - allowDangerousEmailAccountLinking is left at its v5 default (false).
//   If a Google account shares an email with an existing password user,
//   NextAuth blocks the merge rather than silently overwriting the row.
// - To upgrade a Google-created user to CONTRACTOR, an admin can flip
//   the role in /admin/users today. A public role-pick onboarding wizard
//   is a future hardening pass.

