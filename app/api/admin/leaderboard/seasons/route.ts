import { auth } from "@/lib/auth";
import { db } from "@/db";
import { seasons } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

function revalidateSeasonCaches() {
    revalidateTag("seasons", "default");
    revalidateTag("events", "default");
    revalidateTag("leaderboard", "default");
}

export async function GET() {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const all = await db.select().from(seasons).orderBy(seasons.startDate);
    return NextResponse.json(all);
}

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, startDate, endDate, isCurrent } = await req.json();

    const insertSeason = db
        .insert(seasons)
        .values({
            name,
            startDate: startDate ? new Date(startDate) : null,
            endDate: endDate ? new Date(endDate) : null,
            isCurrent: isCurrent ?? false
        })
        .returning();

    // Unset the previous current season in the same transaction
    const result = isCurrent
        ? (await db.batch([db.update(seasons).set({ isCurrent: false }), insertSeason]))[1]
        : await insertSeason;

    revalidateSeasonCaches();
    return NextResponse.json(result[0]);
}

export async function PATCH(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, name, startDate, endDate, isCurrent } = await req.json();

    const updateSeason = db
        .update(seasons)
        .set({
            ...(name !== undefined && { name }),
            ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
            ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
            ...(isCurrent !== undefined && { isCurrent })
        })
        .where(eq(seasons.id, id));

    // Unset the previous current season in the same transaction
    if (isCurrent) {
        await db.batch([db.update(seasons).set({ isCurrent: false }), updateSeason]);
    } else {
        await updateSeason;
    }

    revalidateSeasonCaches();
    return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await req.json();
    await db.delete(seasons).where(eq(seasons.id, id));
    revalidateSeasonCaches();
    return NextResponse.json({ success: true });
}
