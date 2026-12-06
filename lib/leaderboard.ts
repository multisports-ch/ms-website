import { db } from "@/db";
import { eventResults, events, seasonLeaderboard } from "@/db/schema";
import { eq } from "drizzle-orm";
import { rankSeasonResults } from "@/lib/scoring";

export async function recomputeSeasonLeaderboard(seasonId: string) {
    const allResults = await db
        .select({
            userId: eventResults.userId,
            points: eventResults.points,
            type: events.type
        })
        .from(eventResults)
        .innerJoin(events, eq(eventResults.eventId, events.id))
        .where(eq(events.seasonId, seasonId));

    const updatedAt = new Date();
    const ranked = rankSeasonResults(allResults).map((row) => ({ ...row, seasonId, updatedAt }));

    // Full replace for this season, in one transaction so the table is never left empty
    const clearSeason = db.delete(seasonLeaderboard).where(eq(seasonLeaderboard.seasonId, seasonId));
    if (ranked.length > 0) {
        await db.batch([clearSeason, db.insert(seasonLeaderboard).values(ranked)]);
    } else {
        await clearSeason;
    }
}
