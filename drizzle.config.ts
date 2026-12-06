import { defineConfig } from "drizzle-kit";

export default defineConfig({
    schema: "./db/schema.ts",
    out: "./drizzle",
    dialect: "postgresql",
    dbCredentials: {
        // Not needed by `drizzle-kit generate`; migrate/push get it from scripts/db-env.mjs
        url: process.env.DATABASE_URL_UNPOOLED ?? ""
    }
});
