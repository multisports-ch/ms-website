import { describe, expect, it } from "vitest";
import { rankSeasonResults, type ScoredResult } from "@/lib/scoring";

const sport = (userId: string | null, points: number): ScoredResult => ({ userId, points, type: "sport" });
const defi = (userId: string | null, points: number): ScoredResult => ({ userId, points, type: "defi" });

describe("rankSeasonResults", () => {
    it("counts only the best 6 sport results", () => {
        const results = [10, 9, 8, 7, 6, 5, 1, 1].map((points) => sport("alice", points));

        expect(rankSeasonResults(results)).toEqual([{ userId: "alice", totalPoints: 45, rank: 1 }]);
    });

    it("counts every défi result on top of the best 6 sports", () => {
        const results = [
            ...[5, 5, 5, 5, 5, 5, 5].map((points) => sport("bob", points)),
            defi("bob", 3),
            defi("bob", 2)
        ];

        expect(rankSeasonResults(results)[0].totalPoints).toBe(30 + 5);
    });

    it("ignores guests (no userId)", () => {
        expect(rankSeasonResults([sport(null, 50), sport("carol", 1)])).toEqual([
            { userId: "carol", totalPoints: 1, rank: 1 }
        ]);
    });

    it("gives tied totals the same rank and skips the next one", () => {
        const ranked = rankSeasonResults([sport("a", 10), sport("b", 8), sport("c", 8), sport("d", 3)]);

        expect(ranked.map(({ userId, rank }) => [userId, rank])).toEqual([
            ["a", 1],
            ["b", 2],
            ["c", 2],
            ["d", 4]
        ]);
    });

    it("treats missing points as 0 and handles members with only défis", () => {
        expect(rankSeasonResults([{ userId: "dan", points: null, type: "sport" }, defi("eve", 4)])).toEqual([
            { userId: "eve", totalPoints: 4, rank: 1 },
            { userId: "dan", totalPoints: 0, rank: 2 }
        ]);
    });

    it("does not mutate the input order", () => {
        const results = [sport("a", 1), sport("a", 9)];
        rankSeasonResults(results);
        expect(results.map((r) => r.points)).toEqual([1, 9]);
    });
});
