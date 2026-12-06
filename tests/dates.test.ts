import { describe, expect, it } from "vitest";
import { formatCalendarDate, isTodayOrLater, startOfTodayInSwitzerland } from "@/lib/dates";

// Event dates are stored as midnight UTC of the chosen day
const eventDay = new Date("2026-05-03T00:00:00.000Z");

describe("startOfTodayInSwitzerland", () => {
    it("uses the Swiss calendar day, not the UTC one", () => {
        // 23:30 UTC on 2 May is already 01:30 on 3 May in Zurich (summer time)
        expect(startOfTodayInSwitzerland(new Date("2026-05-02T23:30:00Z")).toISOString()).toBe(
            "2026-05-03T00:00:00.000Z"
        );
    });
});

describe("isTodayOrLater", () => {
    it("keeps an event upcoming for its whole day in Switzerland", () => {
        expect(isTodayOrLater(eventDay, new Date("2026-05-03T06:00:00Z"))).toBe(true);
        expect(isTodayOrLater(eventDay, new Date("2026-05-03T21:59:00Z"))).toBe(true); // 23:59 in Zurich
    });

    it("treats the event as past from the next Swiss day", () => {
        expect(isTodayOrLater(eventDay, new Date("2026-05-03T22:01:00Z"))).toBe(false); // 00:01 on 4 May in Zurich
    });

    it("treats undated events as upcoming", () => {
        expect(isTodayOrLater(null)).toBe(true);
    });
});

describe("formatCalendarDate", () => {
    it("never shifts the stored day", () => {
        expect(formatCalendarDate(eventDay, { day: "2-digit", month: "2-digit", year: "numeric" })).toBe("03.05.2026");
        expect(formatCalendarDate(eventDay.toISOString(), { day: "numeric", month: "long" })).toBe("3 mai");
    });
});
