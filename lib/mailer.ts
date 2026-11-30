import nodemailer from "nodemailer";
import { getAppEnvironment } from "./app-environment";

export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }): Promise<boolean> {
    const appEnvironment = getAppEnvironment();
    if (appEnvironment !== "production") {
        console.info(`Email suppressed in ${appEnvironment} environment.`);
        return false;
    }

    const user = process.env.SMTP_USER;
    const password = process.env.SMTP_PASSWORD;
    if (!user || !password) {
        throw new Error("SMTP_USER and SMTP_PASSWORD are required to send production emails.");
    }

    const transporter = nodemailer.createTransport({
        host: "mail.infomaniak.com",
        port: 587,
        secure: false,
        auth: { user, pass: password }
    });

    await transporter.sendMail({
        from: `"Multisports" <${user}>`,
        to,
        subject,
        html
    });

    return true;
}
