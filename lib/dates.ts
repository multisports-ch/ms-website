// Calendar dates (event, season and news dates) are entered as "YYYY-MM-DD" and stored
// as midnight UTC of that day. Treat them as plain dates: format them in UTC so the
// day never shifts, and compare them with today's date in Switzerland.

export const APP_TIME_ZONE = "Europe/Zurich";

/** Midnight UTC of today's calendar date in Switzerland, comparable with stored calendar dates. */
export function startOfTodayInSwitzerland(now: Date = new Date()): Date {
    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: APP_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(now);
    return new Date(`${today}T00:00:00.000Z`);
}

/** True if the calendar date is today or later (Swiss time). Undated events count as upcoming. */
export function isTodayOrLater(date: Date | string | null | undefined, now: Date = new Date()): boolean {
    if (!date) return true;
    return new Date(date).getTime() >= startOfTodayInSwitzerland(now).getTime();
}

/** Formats a stored calendar date (fr-CH) without timezone shifting. */
export function formatCalendarDate(date: Date | string, options: Intl.DateTimeFormatOptions): string {
    return new Date(date).toLocaleDateString("fr-CH", { ...options, timeZone: "UTC" });
}

/** Formats a real point in time (e.g. a submission timestamp) in Swiss time. */
export function formatDateTime(date: Date | string, options: Intl.DateTimeFormatOptions): string {
    return new Date(date).toLocaleString("fr-CH", { ...options, timeZone: APP_TIME_ZONE });
}
