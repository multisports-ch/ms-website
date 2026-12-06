# Multisports

Website of the Multisports association: a public site (calendar, leaderboard, join page, contact form), a member area for event signups, and an admin back office to manage content, the committee, news, seasons, events, results, members and contact messages.

Built with Next.js 16, Auth.js, Drizzle ORM on Neon Postgres, ImageKit for files and Nodemailer (Infomaniak SMTP). Hosted on Vercel.

## Getting started

Requirements: Node.js 22 or newer, and the Vercel CLI for staging and production database commands.

```bash
npm install
cp .env.example .env.local   # then fill in the values (APP_ENV=dev)
npm run db:migrate -- dev    # create or update the database schema
npm run db:seed -- dev       # create the editable content blocks
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='a-long-password' npm run db:seed-admin -- dev
npm run dev
```

Then sign in at http://localhost:3000/login.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests (Vitest) |
| `npm run db:generate` | Create a migration from changes in `db/schema.ts` |
| `npm run db:migrate -- <env>` | Apply pending migrations |
| `npm run db:push -- dev` | Sync the schema without a migration (development only) |
| `npm run db:seed[-admin\|-sample] -- <env>` | Seed data |

## Changing the database schema

1. Edit `db/schema.ts`.
2. Run `npm run db:generate` and review the new SQL file in `drizzle/`. Commit it with the schema change.
3. Apply it with `npm run db:migrate -- dev`, then `-- staging`, then `-- production --confirm-production`.

`db:push` is refused for staging and production, so those databases only change through reviewed migrations.

The first migration, `drizzle/0000_baseline.sql`, is the schema as it was when the project switched from `db:push` to migrations. It is idempotent, so it changes nothing on databases that already exist and creates everything on new ones.

## Database environments

Database commands use `.env.local` for development. For staging and
production, they pull the selected environment variables from the linked Vercel
project into a temporary file, use them for the command, and then remove it.
You need the Vercel CLI installed, to be logged in, and to have linked this
repository to the correct Vercel project (`vercel login` and `vercel link`).

| Environment | Environment file | Selector |
| --- | --- | --- |
| Development | `.env.local` | `dev` |
| Staging / preproduction | Vercel Preview variables | `staging` |
| Production | Vercel Production variables | `production` |

For example, to seed staging, run `npm run db:seed -- staging`. Omitting the
selector defaults to development. Production commands require the additional
`--confirm-production` argument, for example
`npm run db:migrate -- production --confirm-production`. Database commands require
`APP_ENV` and the appropriate database URL (`DATABASE_URL` for seeds,
`DATABASE_URL_UNPOOLED` for migrations) in the selected environment.

Non-production environments never send email. Configure Vercel Preview with
`APP_ENV=staging` and `IMAGEKIT_FOLDER_PREFIX=/staging`; configure Production
with `APP_ENV=production` and `IMAGEKIT_FOLDER_PREFIX=/`. Local development
uses `.env.local` with `APP_ENV=dev` and `IMAGEKIT_FOLDER_PREFIX=/dev`.
ImageKit uploads are stored under that prefix, with each request's folder
appended to it.
