import { auth } from "@/lib/auth";
import { db } from "@/db";
import { eventResults, events, users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { recomputeSeasonLeaderboard } from "@/lib/leaderboard";

export async function GET() {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const members = await db
        .select({
            id: users.id,
            name: users.name,
            email: users.email,
            role: users.role,
            createdAt: users.createdAt
        })
        .from(users)
        .orderBy(users.createdAt);

    return NextResponse.json(members);
}

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, email: rawEmail, password, role: rawRole } = await req.json();
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const role = rawRole ?? "member";

    if (!email || typeof password !== "string" || !password) {
        return NextResponse.json({ error: "Email et mot de passe requis." }, { status: 400 });
    }

    if (role !== "member" && role !== "admin") {
        return NextResponse.json({ error: "Rôle invalide." }, { status: 400 });
    }

    if (password.length < 8) {
        return NextResponse.json({ error: "Le mot de passe doit contenir au moins 8 caractères." }, { status: 400 });
    }

    // Check if email already exists
    const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(sql`lower(${users.email})`, email))
        .limit(1);

    if (existing[0]) {
        return NextResponse.json({ error: "Un compte avec cet email existe déjà." }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 12);

    const result = await db
        .insert(users)
        .values({
            name: typeof name === "string" && name.trim() ? name.trim() : null,
            email,
            password: hashed,
            role
        })
        .returning({
            id: users.id,
            name: users.name,
            email: users.email,
            role: users.role,
            createdAt: users.createdAt
        });

    return NextResponse.json(result[0]);
}

export async function DELETE(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await req.json();

    // Prevent self-deletion
    if (id === session.user.id) {
        return NextResponse.json({ error: "Vous ne pouvez pas supprimer votre propre compte." }, { status: 400 });
    }

    // Seasons where this member scored: their results disappear with the account (cascade)
    const affectedSeasons = await db
        .selectDistinct({ seasonId: events.seasonId })
        .from(eventResults)
        .innerJoin(events, eq(eventResults.eventId, events.id))
        .where(eq(eventResults.userId, id));

    await db.delete(users).where(eq(users.id, id));

    for (const { seasonId } of affectedSeasons) {
        if (seasonId) await recomputeSeasonLeaderboard(seasonId);
    }

    revalidateTag("leaderboard", "default");
    return NextResponse.json({ success: true });
}

export async function PATCH(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, name } = await req.json();

    if (!id || typeof id !== "string" || typeof name !== "string") {
        return NextResponse.json({ error: "Données invalides." }, { status: 400 });
    }

    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
        return NextResponse.json({ error: "Le nom ne peut pas être vide." }, { status: 400 });
    }

    await db.update(users).set({ name: trimmedName }).where(eq(users.id, id));
    revalidateTag("leaderboard", "default");
    return NextResponse.json({ success: true });
}
