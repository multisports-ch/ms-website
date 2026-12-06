import { auth } from "@/lib/auth";
import { db } from "@/db";
import { eventSignups, events } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { isTodayOrLater } from "@/lib/dates";

export async function GET(req: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
    const { eventId } = await params;
    const session = await auth();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if current user is signed up
    const signup = await db
        .select()
        .from(eventSignups)
        .where(and(eq(eventSignups.eventId, eventId), eq(eventSignups.userId, session.user.id)))
        .limit(1);

    // Get total signup count
    const all = await db.select().from(eventSignups).where(eq(eventSignups.eventId, eventId));

    return NextResponse.json({
        isSignedUp: signup.length > 0,
        totalSignups: all.length
    });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
    const { eventId } = await params;
    const session = await auth();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check event exists
    const event = await db.select().from(events).where(eq(events.id, eventId)).limit(1);

    if (!event[0]) {
        return NextResponse.json({ error: "Événement introuvable." }, { status: 404 });
    }

    if (!event[0].signupOpen) {
        return NextResponse.json({ error: "Les inscriptions sont fermées." }, { status: 403 });
    }

    if (!isTodayOrLater(event[0].date)) {
        return NextResponse.json({ error: "Cet événement est terminé." }, { status: 403 });
    }

    // Prevent duplicate signup
    const existing = await db
        .select()
        .from(eventSignups)
        .where(and(eq(eventSignups.eventId, eventId), eq(eventSignups.userId, session.user.id)))
        .limit(1);

    if (existing[0]) {
        return NextResponse.json({ error: "Vous êtes déjà inscrit(e)." }, { status: 409 });
    }

    // onConflictDoNothing: a double click can't create a second signup (unique index)
    await db
        .insert(eventSignups)
        .values({ eventId, userId: session.user.id })
        .onConflictDoNothing();

    return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
    const { eventId } = await params;
    const session = await auth();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await db
        .delete(eventSignups)
        .where(and(eq(eventSignups.eventId, eventId), eq(eventSignups.userId, session.user.id)));

    return NextResponse.json({ success: true });
}
