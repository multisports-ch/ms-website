# Multisports

Website for **Multisports**, a Swiss sports association (prices in CHF). Members try a different sport every ~6 weeks, plus "défis" (challenges). The site has a public part, a member area and an admin back office.

**All user-facing text is French** (fr-CH). Keep new UI strings, error messages and emails in French.

## Stack

- Next.js 16 (App Router, React 19, Turbopack) on **Vercel**
- Auth.js v5 (`next-auth@beta`): Credentials provider (email + bcrypt password) with **JWT sessions**. `lib/auth.ts`
- Drizzle ORM + **Neon** Postgres over HTTP (`drizzle-orm/neon-http`). Schema in `db/schema.ts`
- **ImageKit** for images and documents (`lib/imagekit.ts`). Uploads go under `IMAGEKIT_FOLDER_PREFIX` (see `lib/app-environment.ts`)
- **Nodemailer** with Infomaniak SMTP (`lib/mailer.ts`). Emails are sent **only when APP_ENV=production**; elsewhere they are logged and suppressed
- Tailwind CSS v4 (`app/globals.css` defines `--primary`, `--accent`, etc.)

## Commands

```bash
npm run dev                          # local dev (uses .env.local)
npm run build
npm run typecheck                    # tsc --noEmit
npm run lint                         # ESLint (0 errors expected; warnings tracked below)
npm test                             # Vitest unit tests in tests/
npm run db:generate                  # create a migration in drizzle/ after editing db/schema.ts
npm run db:migrate -- dev            # apply migrations (dev|staging|production)
npm run db:push -- dev               # quick schema sync, development only
npm run db:seed -- dev               # seed content blocks
npm run db:seed-admin -- dev         # needs SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD
npm run db:seed-sample -- dev        # sample data
```

**Schema changes always go through migrations**: edit `db/schema.ts`, run `npm run db:generate`, review and commit the SQL in `drizzle/`. `db:push` is refused outside development. `drizzle/0000_baseline.sql` was made idempotent by hand, so don't regenerate it. Hand-written data fixes can be prepended to a generated migration (see `0001`).

`scripts/db-env.mjs` loads `.env.local` for dev. For staging and production it pulls the variables from Vercel (`vercel env pull`). Production commands require `--confirm-production`. **Never run DB commands against production unless the user explicitly asks.**

Environment variables: see `.env.example`. Never read or print the real `.env.local`, `.env.preprod` or `.env.prod`.

## Layout

```
app/(public)/      public site: home, calendar, leaderboard, join, contact
app/(member)/      /dashboard: member area (event signups, change password)
app/(admin)/       /admin/*: back office (content, committee, news, seasons/events/results, signups, members, contact)
app/api/           route handlers; admin endpoints under app/api/admin/*
app/login, forgot-password, reset-password
components/{admin,member,public,shared}/
lib/queries.ts     cached read queries (unstable_cache + tags) used by public pages
lib/scoring.ts     pure leaderboard rules (tested); lib/leaderboard.ts stores them per season
lib/dates.ts       calendar date helpers (see "Dates" below)
proxy.ts           redirects for /admin and /dashboard (Next 16 name for middleware)
db/                schema, Drizzle client, seed scripts
drizzle/           SQL migrations
tests/             Vitest unit tests (pure code only, no DB)
```

## Domain rules

- **Roles**: `member` or `admin` (`users.role`). The `jwt` callback in `lib/auth.ts` re-reads the role from the DB on every request, so role changes and deletions take effect immediately.
- **Seasons**: exactly one has `isCurrent = true`. Public pages show the current season.
- **Events** have `type`: `"sport"` or `"defi"`. Prices are stored in **centimes** (integer). Divide by 100 to display, and the API multiplies by 100 on write.
- **Signups**: a signup belongs to either a member (`userId`) or a guest (`guestId`). Guests sign up publicly from the calendar and join pages (name, email, phone) and receive a confirmation email built from the content blocks `template_email_guest` and `template_email_guest_subject` (placeholders such as `{{name}}`, `{{eventName}}`, `{{eventDateTime}}`). Admins can remove guest signups only.
- **Results and leaderboard**: admins enter per-event results (rank, result text, points). Guests can appear in results but score no points. `rankSeasonResults` (`lib/scoring.ts`) applies the rule: **the best 6 sport results plus all défi results**, with tied totals sharing a rank. `recomputeSeasonLeaderboard` stores the totals in `season_leaderboard`. Call it whenever results change, including when an event, a member or an event's type changes.
- **DB constraints**: each signup and each result has exactly one of `userId`/`guestId`. A member or guest can sign up only once per event (unique indexes; inserts use `onConflictDoNothing`).
- **Content blocks** (`content_blocks`): editable texts, images and files keyed by id (such as `home_hero_title` or `join_rules_document`). The editor UI picks the input type from the id: ids containing `image` get an image upload, `doc`/`file` a file upload, and `join_membership_form` a URL field. Pages fall back to hardcoded French text when a block is empty.

## Dates

Event, season and news dates are entered as `YYYY-MM-DD` and stored as **midnight UTC** of that day. Use `lib/dates.ts`:
- `formatCalendarDate(date, options)` to display them (it formats in UTC so the day never shifts). Don't call `toLocaleDateString` directly on these dates.
- `startOfTodayInSwitzerland()` / `isTodayOrLater(date)` for "upcoming" and "past" checks. An event stays upcoming, and open for signups, for its whole day in Swiss time.
- Use `formatDateTime` for real timestamps (submissions, signups), which formats them in Europe/Zurich time.

## Conventions

- **Admin API routes** must check the session at the start of **every** handler, including GET:
  ```ts
  const session = await auth();
  if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  ```
- **Public pages stay static**: don't call `auth()` in the public layout or pages, because that would make every public page dynamic. The header reads the session in the browser (`SessionProvider` in `app/(public)/layout.tsx`, `components/public/AccountButton.tsx`). It shows "Connexion" for visitors and the user's name, linking to `/dashboard`, once signed in. `/dashboard` links back to the site and, for admins only, to `/admin/dashboard`.
- **Caching**: public reads go through `lib/queries.ts` with tags `content-blocks`, `committee-members`, `seasons`, `events`, `leaderboard`, `news`, `signups`. After an admin write, call `revalidateTag(tag, "default")` for every affected tag.
- **Privacy**: never send member emails or phone numbers to public pages or public APIs (watch what gets serialized into client component props).
- **Emails**: always store and compare them **lowercased**. Use `sql\`lower(${users.email})\`` when looking them up, because older rows may be mixed-case.
- **Public forms** (contact, guest signup, forgot password) use a hidden `website` honeypot field and `lib/rate-limit.ts`.
- Escape user input before putting it into email HTML.
- **ImageKit files**: delete a replaced or removed file (`deleteImageKitFile`) only **after** the DB no longer points to it, never before.
- **Multi-step writes** (delete then insert, toggling `isCurrent`, etc.) go in one `db.batch([...])`, which the Neon HTTP driver runs as a single transaction.
- Client `fetch` calls must check `res.ok` and show an error in French (admin forms may use `alert`).
- Code style: 4-space indent, double quotes, no trailing commas, `@/` import alias.

## Known issues / backlog

- **Lint warnings**: `react-hooks/set-state-in-effect` and `exhaustive-deps` in admin client pages, which load data in `useEffect`. Refactor to server components or a data hook, then set the rule back to "error" in `eslint.config.mjs`.
- The rate limiter is in-memory and per serverless instance, so it is best-effort only.
- `events.seasonId`, `date` and `name` are nullable in the DB.
- Code-quality backlog:
  - add a `requireAdmin()` helper for the repeated auth check
  - add zod validation for request bodies
  - remove dead code: `lib/config.ts`, `/api/imagekit/auth`, `getEventSignupCount`, `getUpcomingEvents`, and `getSeasonEvents` (duplicate of `getSeasonEventsAll`)
  - fix N+1 queries on the leaderboard and admin signups pages
  - upload files from the browser straight to ImageKit (the base64 API route hits Vercel's 4.5 MB body limit)
  - keep the public layout as a server component, with only the header as a client component
  - fix accessibility issues (`<button>` inside `<Link>`, modals without Escape or focus handling, labels without `htmlFor`)
