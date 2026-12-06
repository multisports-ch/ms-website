// Pure scoring rules for the season leaderboard (no database access, easy to test).

export const COUNTED_SPORT_RESULTS = 6;

export interface ScoredResult {
    userId: string | null;
    points: number | null;
    type: "sport" | "defi";
}

export interface RankedMember {
    userId: string;
    totalPoints: number;
    rank: number;
}

/**
 * Season total = best 6 sport results + all défi results.
 * Guests (no userId) are ignored. Equal totals share a rank (1, 2, 2, 4...).
 */
export function rankSeasonResults(results: ScoredResult[]): RankedMember[] {
    const sportsByUser = new Map<string, number[]>();
    const defisByUser = new Map<string, number[]>();

    for (const row of results) {
        if (!row.userId) continue;

        const scoresByUser = row.type === "sport" ? sportsByUser : defisByUser;
        const points = scoresByUser.get(row.userId) ?? [];
        points.push(Number(row.points ?? 0));
        scoresByUser.set(row.userId, points);
    }

    const userIds = new Set([...sportsByUser.keys(), ...defisByUser.keys()]);
    const totals = Array.from(userIds)
        .map((userId) => {
            const bestSports = [...(sportsByUser.get(userId) ?? [])]
                .sort((a, b) => b - a)
                .slice(0, COUNTED_SPORT_RESULTS);
            const allDefis = defisByUser.get(userId) ?? [];

            return {
                userId,
                totalPoints: [...bestSports, ...allDefis].reduce((sum, point) => sum + point, 0)
            };
        })
        .sort((a, b) => b.totalPoints - a.totalPoints || a.userId.localeCompare(b.userId));

    let currentRank = 1;
    return totals.map((row, index) => {
        if (index > 0 && row.totalPoints !== totals[index - 1].totalPoints) {
            currentRank = index + 1;
        }
        return { ...row, rank: currentRank };
    });
}
