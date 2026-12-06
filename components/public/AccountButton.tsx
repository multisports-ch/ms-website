"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { UserRound } from "lucide-react";

interface Props {
    className?: string;
    onNavigate?: () => void;
}

// "Connexion" for visitors; the user's name (linking to their member area) once signed in.
// The session is read in the browser so the public pages stay statically cached.
export default function AccountButton({ className = "", onNavigate }: Props) {
    const { data: session, status } = useSession();
    const base = `inline-flex items-center justify-center gap-2 ${className}`;

    if (status === "loading") {
        // Keep the button's space while the session loads, to avoid layout shift
        return (
            <span aria-hidden="true" className={`${base} invisible`}>
                Connexion
            </span>
        );
    }

    if (!session?.user) {
        return (
            <Link href="/login" onClick={onNavigate} className={base}>
                Connexion
            </Link>
        );
    }

    const label = session.user.name || session.user.email || "Mon espace";

    return (
        <Link href="/dashboard" onClick={onNavigate} title="Mon espace membre" className={base}>
            <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="max-w-40 truncate">{label}</span>
        </Link>
    );
}
