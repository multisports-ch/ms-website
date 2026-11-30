# Multisports

TBD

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

For example, to seed staging, run `npm run db:seed -- staging`. The other seed
commands are `npm run db:seed-admin -- staging` and
`npm run db:seed-sample -- staging`. To apply the current Drizzle schema, run
`npm run db:push -- dev` (or use `staging`).

Omitting the selector defaults to development. Production commands require the
additional `--confirm-production` argument, for example
`npm run db:push -- production --confirm-production`. Database commands require
`APP_ENV` and the appropriate database URL (`DATABASE_URL` for seeds,
`DATABASE_URL_UNPOOLED` for schema pushes) in the selected environment.

Non-production environments never send email. Configure Vercel Preview with
`APP_ENV=staging` and `IMAGEKIT_FOLDER_PREFIX=/staging`; configure Production
with `APP_ENV=production` and `IMAGEKIT_FOLDER_PREFIX=/`. Local development
uses `.env.local` with `APP_ENV=dev` and `IMAGEKIT_FOLDER_PREFIX=/dev`.
ImageKit uploads are stored under that prefix, with each request's folder
appended to it.