import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import dotenv from "dotenv";

const environments = {
    dev: { appEnvironment: "development", envFile: ".env.local" },
    development: { appEnvironment: "development", envFile: ".env.local" },
    preprod: { appEnvironment: "staging", vercelEnvironment: "preview" },
    staging: { appEnvironment: "staging", vercelEnvironment: "preview" },
    prod: { appEnvironment: "production", vercelEnvironment: "production" },
    production: { appEnvironment: "production", vercelEnvironment: "production" }
};

const commands = {
    // Apply pending migrations from ./drizzle (the way to change staging/production schemas)
    migrate: ["drizzle-kit", "migrate"],
    // Quick schema sync without migration files: development only
    push: ["drizzle-kit", "push"],
    seed: ["tsx", "db/seed.ts"],
    "seed-admin": ["tsx", "db/seed-admin.ts"],
    "seed-sample": ["tsx", "db/seed-sample.ts"]
};

const [operation, environmentName = "dev", ...flags] = process.argv.slice(2);
const environment = environments[environmentName];
const command = commands[operation];

function run(executable, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(executable, args, {
            cwd: process.cwd(),
            env: process.env,
            stdio: "inherit",
            shell: process.platform === "win32"
        });

        child.on("error", reject);
        child.on("exit", (code, signal) => {
            if (signal) {
                reject(new Error(`${executable} terminated by signal ${signal}.`));
            } else if (code !== 0) {
                reject(new Error(`${executable} exited with code ${code ?? 1}.`));
            } else {
                resolve();
            }
        });
    });
}

async function main() {
    if (!command) {
        throw new Error(`Unknown database command: ${operation ?? "(missing)"}`);
    }

    if (!environment) {
        throw new Error(`Unknown environment: ${environmentName}`);
    }

    if (operation === "push" && environment.appEnvironment !== "development") {
        throw new Error(
            "db:push is only allowed in development. Use `npm run db:generate` then `npm run db:migrate -- <env>`."
        );
    }

    if (environment.appEnvironment === "production" && !flags.includes("--confirm-production")) {
        throw new Error("Production database commands require --confirm-production.");
    }

    let temporaryDirectory;
    try {
        let envFile = environment.envFile;
        if (environment.vercelEnvironment) {
            temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "multisports-env-"));
            envFile = path.join(temporaryDirectory, ".env");
            console.info(`Pulling ${environment.vercelEnvironment} environment variables from Vercel...`);
            await run("vercel", ["env", "pull", envFile, "--environment", environment.vercelEnvironment]);
        }

        const resolvedEnvFile = path.resolve(envFile);
        const loadedEnv = dotenv.config({ path: resolvedEnvFile, override: true });
        if (loadedEnv.error) {
            throw new Error(`Could not load ${envFile}: ${loadedEnv.error.message}`);
        }

        const configuredEnvironment = process.env.APP_ENV?.trim().toLowerCase();
        const validAppEnvironments = {
            development: ["dev", "development"],
            staging: ["preprod", "staging"],
            production: ["prod", "production"]
        };
        if (!validAppEnvironments[environment.appEnvironment].includes(configuredEnvironment)) {
            throw new Error(`${envFile} must set APP_ENV for ${environment.appEnvironment}.`);
        }

        const requiredDatabaseUrl = operation === "push" || operation === "migrate" ? "DATABASE_URL_UNPOOLED" : "DATABASE_URL";
        if (!process.env[requiredDatabaseUrl]) {
            throw new Error(`${requiredDatabaseUrl} is missing from ${envFile}.`);
        }

        console.info(`Running ${operation} against ${environment.appEnvironment}.`);
        const executable = process.platform === "win32" ? "npx.cmd" : "npx";
        await run(executable, command);
    } finally {
        if (temporaryDirectory) {
            await rm(temporaryDirectory, { recursive: true, force: true });
        }
    }
}

main().catch((error) => {
    if (error.code === "ENOENT") {
        console.error("Could not start a required command. Ensure Vercel CLI and project dependencies are installed.");
    } else {
        console.error(error.message);
    }
    process.exitCode = 1;
});
