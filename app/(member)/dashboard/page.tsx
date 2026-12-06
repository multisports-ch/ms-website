import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import { db } from "@/db";
import { eventSignups } from "@/db/schema";
import { eq } from "drizzle-orm";
import SignOutButton from "@/components/shared/SignOutButton";
import ChangePasswordForm from "@/components/shared/ChangePasswordForm";
import MemberEventSignup from "@/components/member/MemberEventSignup";
import { getCurrentSeason, getSeasonEventsAll } from "@/lib/queries";
import { isTodayOrLater } from "@/lib/dates";

export default async function MemberDashboardPage() {
    const session = await auth();
    if (!session) redirect("/login");
    const isAdmin = session.user.role === "admin";
    const currentSeason = await getCurrentSeason();
    const seasonEvents = currentSeason ? await getSeasonEventsAll(currentSeason.id) : [];

    const mySignups =
        seasonEvents.length > 0
            ? await db
                  .select({ eventId: eventSignups.eventId })
                  .from(eventSignups)
                  .where(eq(eventSignups.userId, session.user.id))
            : [];

    const mySignupEventIds = mySignups.map((s) => s.eventId);

    return (
        <div className="min-h-screen bg-background">
            {/* Top bar */}
            <header className="border-b border-border bg-card">
                <div className="px-6 md:px-12 min-h-16 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
                        <span className="font-bold text-foreground">Espace membre</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            Retour au site
                        </Link>
                        {isAdmin && (
                            <Link
                                href="/admin/dashboard"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-800 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-gray-700"
                            >
                                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                                Tableau de bord admin
                            </Link>
                        )}
                        <SignOutButton />
                    </div>
                </div>
            </header>

            <main className="px-6 md:px-12 py-12 max-w-2xl flex flex-col gap-10">
                {/* Welcome */}
                <div>
                    <div className="w-8 h-1 rounded-full mb-3" style={{ backgroundColor: "var(--accent)" }} />
                    <h1 className="text-4xl font-black text-foreground">
                        Bonjour, {session.user.name ?? session.user.email} 👋
                    </h1>
                    <p className="text-muted-foreground mt-2">Bienvenue dans votre espace membre Multisports.</p>
                </div>

                {/* Full season event signups */}
                {currentSeason && (
                    <div className="bg-card border border-border rounded-2xl p-6">
                        <h2 className="text-lg font-bold text-foreground mb-1">Saison {currentSeason.name}</h2>
                        <p className="text-sm text-muted-foreground mb-6">
                            Consultez tous les événements et inscrivez-vous à l'avance aux activités ouvertes.
                        </p>
                        {seasonEvents.length > 0 ? (
                            <div className="flex flex-col gap-4">
                                {seasonEvents.map((event) => {
                                    const isUpcoming = isTodayOrLater(event.date);
                                    return (
                                        <MemberEventSignup
                                            key={event.id}
                                            event={{
                                                ...event,
                                                date: event.date ? new Date(event.date).toISOString() : null
                                            }}
                                            isSignedUp={mySignupEventIds.includes(event.id)}
                                            canSignup={isUpcoming && event.signupOpen}
                                        />
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">Aucun événement dans cette saison.</p>
                        )}
                    </div>
                )}

                {/* Change password */}
                <div className="bg-card border border-border rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-foreground mb-1">Changer le mot de passe</h2>
                    <p className="text-sm text-muted-foreground mb-6">
                        Choisissez un mot de passe d'au moins 8 caractères.
                    </p>
                    <ChangePasswordForm />
                </div>
            </main>
        </div>
    );
}
