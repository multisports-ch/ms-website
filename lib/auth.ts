import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

export const { handlers, signIn, signOut, auth } = NextAuth({
    session: { strategy: "jwt" },
    pages: {
        signIn: "/login"
    },
    providers: [
        Credentials({
            name: "credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (typeof credentials?.email !== "string" || typeof credentials?.password !== "string") return null;

                const email = credentials.email.trim().toLowerCase();
                const user = await db
                    .select()
                    .from(users)
                    .where(eq(sql`lower(${users.email})`, email))
                    .limit(1);

                if (!user[0] || !user[0].password) return null;

                const passwordMatch = await bcrypt.compare(credentials.password as string, user[0].password);

                if (!passwordMatch) return null;

                return {
                    id: user[0].id,
                    email: user[0].email,
                    name: user[0].name,
                    role: user[0].role
                };
            }
        })
    ],
    callbacks: {
        async jwt({ token, user }) {
            // On sign in, user object is available — attach role to token
            if (user) {
                token.id = user.id;
                token.role = (user as { role?: "member" | "admin" }).role;
                return token;
            }

            // On every later request, re-read the user so that role changes and
            // account deletions take effect immediately (returning null ends the session).
            if (typeof token.id !== "string") return null;
            const current = await db
                .select({ role: users.role, name: users.name })
                .from(users)
                .where(eq(users.id, token.id))
                .limit(1);
            if (!current[0]) return null;

            token.role = current[0].role;
            token.name = current[0].name;
            return token;
        },
        async session({ session, token }) {
            // Expose id and role on the session object
            if (token) {
                session.user.id = token.id as string;
                session.user.role = token.role as "member" | "admin";
            }
            return session;
        }
    }
});
