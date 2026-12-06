import { db } from "@/db";
import { contactSubmissions } from "@/db/schema";
import { sendEmail } from "@/lib/mailer";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, isRateLimited, tooManyRequestsMessage } from "@/lib/rate-limit";

function escapeHtml(value: string): string {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

export async function POST(req: NextRequest) {
    const { name: rawName, email: rawEmail, message: rawMessage, website } = await req.json();

    // Honeypot: bots fill the hidden "website" field. Pretend it worked.
    if (website) {
        return NextResponse.json({ success: true });
    }

    const name = typeof rawName === "string" ? rawName.trim() : "";
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const message = typeof rawMessage === "string" ? rawMessage.trim() : "";

    if (!name || !email || !message) {
        return NextResponse.json({ error: "Tous les champs sont requis." }, { status: 400 });
    }

    if (name.length > 200 || email.length > 320 || message.length > 5000) {
        return NextResponse.json({ error: "Message trop long." }, { status: 400 });
    }

    if (isRateLimited(`contact:ip:${getClientIp(req)}`, 5, 15 * 60 * 1000)) {
        return NextResponse.json({ error: tooManyRequestsMessage }, { status: 429 });
    }

    await db.insert(contactSubmissions).values({ name, email, message });

    try {
        await sendEmail({
            to: "multisports@etik.com",
            subject: `Nouveau message de contact de ${name}`,
            html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                <h2>Nouveau message de contact</h2>
                <p><strong>Nom :</strong> ${escapeHtml(name)}</p>
                <p><strong>Email :</strong> ${escapeHtml(email)}</p>
                <p><strong>Message :</strong></p>
                <p>${escapeHtml(message).replaceAll("\n", "<br />")}</p>
            </div>
        `
        });
    } catch (error) {
        // The message is saved and visible in the admin, so don't fail the request
        console.error("Contact notification email failed", error);
    }

    return NextResponse.json({ success: true });
}
