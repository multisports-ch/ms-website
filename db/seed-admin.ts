import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "./index";
import { users } from "./schema";

async function main() {
    const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to seed the admin account.");
    }

    if (password.length < 12) {
        throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await db
        .insert(users)
        .values({
            email,
            name: "Admin",
            password: hashedPassword,
            role: "admin"
        })
        .onConflictDoNothing();

    console.log(`Admin user ${email} seeded (skipped if it already existed).`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
