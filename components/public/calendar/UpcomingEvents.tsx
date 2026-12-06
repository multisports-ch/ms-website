"use client";

import { useState } from "react";
import GuestSignupModal from "@/components/public/GuestSignupModal";
import { formatCalendarDate, isTodayOrLater } from "@/lib/dates";

interface Event {
    id: string;
    name: string | null;
    type: "sport" | "defi";
    date: string | null;
    time: string | null;
    location: string | null;
    memberPrice: number | null;
    guestPrice: number | null;
    signupOpen: boolean;
}

interface Props {
    events: Event[];
}

function EventCard({ event }: { event: Event }) {
    const [modalOpen, setModalOpen] = useState(false);

    return (
        <>
            <div
                className={`bg-card border-2 rounded-2xl p-4 sm:p-6 flex flex-col gap-4 min-w-0 ${
                    event.type === "sport" ? "border-primary" : "border-purple-400"
                }`}
            >
                {/* Type badge */}
                <div className="flex items-center justify-between">
                    <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                            event.type === "sport" ? "text-white" : "bg-purple-100 text-purple-700"
                        }`}
                        style={event.type === "sport" ? { backgroundColor: "var(--primary)" } : {}}
                    >
                        {event.type === "sport" ? "⚽ Sport" : "🎯 Défi"}
                    </span>
                    {event.date && isTodayOrLater(event.date) && (
                        <span
                            className="text-xs font-bold px-2.5 py-1 rounded-full"
                            style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
                        >
                            À venir
                        </span>
                    )}
                </div>

                {/* Name */}
                <h3 className="text-xl sm:text-2xl font-black text-foreground wrap-break-word">{event.name}</h3>

                {/* Details */}
                <div className="flex flex-col gap-2 text-sm">
                    {event.date && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <span>📅</span>
                            <span>
                                {formatCalendarDate(event.date, {
                                    weekday: "long",
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric"
                                })}
                                {event.time && ` à ${event.time}`}
                            </span>
                        </div>
                    )}
                    {event.location && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <span>📍</span>
                            <span>{event.location}</span>
                        </div>
                    )}
                    <div className="flex items-center gap-4 mt-1">
                        {event.memberPrice !== null && (
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Membres
                                </span>
                                <span className="font-bold text-foreground">
                                    CHF {(event.memberPrice / 100).toFixed(2)}
                                </span>
                            </div>
                        )}
                        {event.guestPrice !== null && (
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Invités
                                </span>
                                <span className="font-bold text-foreground">
                                    CHF {(event.guestPrice / 100).toFixed(2)}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Signup button for guests */}
                <button
                    onClick={() => setModalOpen(true)}
                    className="mt-auto w-full py-3 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: "var(--primary)" }}
                >
                    S'inscrire comme invité
                </button>
            </div>

            {modalOpen && (
                <GuestSignupModal eventId={event.id} eventName={event.name} onClose={() => setModalOpen(false)} />
            )}
        </>
    );
}

export default function UpcomingEvents({ events }: Props) {
    if (events.length === 0) {
        return (
            <section>
                <h2 className="text-2xl font-black text-foreground mb-6">Prochains événements</h2>
                <p className="text-muted-foreground">Aucun événement à venir pour le moment.</p>
            </section>
        );
    }

    return (
        <section>
            <h2 className="text-2xl font-black text-foreground mb-6">Prochains événements</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {events.map((event) => (
                    <EventCard key={event.id} event={event} />
                ))}
            </div>
        </section>
    );
}
