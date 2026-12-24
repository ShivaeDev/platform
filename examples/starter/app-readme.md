# {{appName}}

An application built on the ShivaeDev framework, with PostgreSQL persistence, authenticated RPC and React forms. The notes example includes a background word-count worker and private per-account notes. Apps generated with `--minimal` start without that example.

```tsx
const query = useQuery(notes.list.query());
```

A module writes each operation once, as `payload` and `*run` in its own file under `<module>/server/`, and lists them with `defineModule` in a module file named after its export, such as `Notes.ts` in the notes example. Browser-safe schemas live in `<module>/model.ts`. `pnpm generate` derives each operation's success and rejections from `run` and writes the module's wire and browser contract to `src/generated/<module path>`; client code imports the contract from there and never an operation or module file. Server code lives in `src/server`, and the browser entry point in `src/client/main.tsx`. The application owns its UI and session policy; Effect services, transactions and native RPC connect the layers.

To remove the example, delete `src/modules/notes` and the `@tanstack/react-table` lines in `package.json` and `pnpm-workspace.yaml`, then run `pnpm install` and `pnpm ready`. `create-app update` then leaves the example out, too. Add your app's first module under `src/modules`: its `server/registration.ts`, exported and written `satisfies AppModule`, registers it on the server by its folder, because `pnpm generate` lists every such registration in `src/generated/server/modules.ts`, and its `client/module.tsx`, an exported `clientModule(...)`, adds its contracts and screens to the browser the same way, through `src/generated/client/modules.ts`. Each server module carries its queues and workers for both application processes.

A client module's parts, from `clientModule` in `@shivaedev/react/client/module.ts`, include optional `menu` and `overlays` arrays of React nodes and a `footer` React node beside `routes`. The shared route shell shows signed-in people a Main navigation with Home, the menu entries, Administration for those who may open it, Your account and Sign out ([`src/client/MainMenu.tsx`](src/client/MainMenu.tsx)), then route content, overlays and footer content. Each slot follows the generated list's path order, preserving array order within a module. A module without slots adds nothing to them. A route that sets `fullScreen: true` in its `staticData`, or sits under a parent route that does, renders without the Main navigation and footer; the shell's loading line and the overlays stay. A page that throws while it renders shows Platform's failure screen with Retry inside the shell and is reported to the server, so the app needs no error boundary for its pages; give a route its own `errorComponent` to show something else there. A module's optional `warm` array names bound queries the session keeps subscribed until sign-out, such as notes' `notes.list.query()`, so their screens open with current data; each listed query holds one subscription on the host for the whole session.

Public and marketing pages live in [`src/client/marketing/module.tsx`](src/client/marketing/module.tsx): a home at `/` and an About page at `/about`, with placeholder copy to replace and their own layout with Sign in and Create account links. Each route declares `staticData: { marketing: true }`, so it is public whether or not a session exists and renders outside the app's shell. Add another page, such as `/pricing`, as one more route in that module with the same `staticData`, and keep session reads, loaders and path parameters out of it. Its title and description also make the picture that a chat shows for a shared link, beside the app's name and `public/favicon.svg` from `index.html`; the build adds the page to `/sitemap.xml`. A signed-out visitor at `/` sees the marketing home and a signed-in one sees the app's own home; sign-out and account deletion land on `/`. A route that needs a session still sends a signed-out visitor to sign-in with the requested location to return to.

Server registrations satisfy `AppModule` and carry `{ migrations, module, services }`, where `module` is the defined module the host serves through its generated handlers. Use native Layers for services and `migrationsIn(import.meta.dirname)` from `@shivaedev/server/migrationsIn.ts` for migrations; the app combines those of all registrations. Optional `admin`, `ports`, `queues` and `workers` stay on that same registration. The Jobs page shows these queues, each with its name in words.

`index.html` covers the time before the bundle runs. The `data-theme` on its `<html>` is the theme of a visitor who has not chosen one: `system`, `light` or `dark`. For it the build puts a script into the page's head that turns the page light or dark before the first paint, by the class `dark` that `main.css` reads. `ThemeToggle.tsx` changes the choice with `useTheme` from `@shivaedev/react/client/useTheme.ts`. `#root` holds an outline of the page in the app's Tailwind classes, which `main.css` names as a source so the built stylesheet carries them; the app's first render replaces the outline. An app that adds a `script-src` content security policy must allow the inline script.

Client code imports outside libraries such as Lucide, Base UI, TanStack Router and the `cn` styling helper directly, and so does server code; `adapters/` holds only what Quality forbids elsewhere because a library requires it. This app starts with an empty Quality baseline.

## Develop and test

Use Node 24 or newer and pnpm. After cloning, run:

```sh
pnpm run setup
pnpm dev
```

Setup installs dependencies and Quality's pre-commit hook when this app has its own Git repository. Installing runs `pnpm generate`, which writes `src/generated` from the app's defined modules; that folder stays out of Git, and `pnpm dev`, `pnpm lint`, the tests and `pnpm build` generate again first. Development first prepares the development and test databases, then starts the server, worker and Vite. Open `http://127.0.0.1:5173`, create an account and add a note.

The git-ignored `.env.local` contains local database URLs and an authentication secret. On a new checkout, copy `.env.example` to `.env.local` and replace `BETTER_AUTH_SECRET` with the output of `openssl rand -base64 32`. Have PostgreSQL 18 on loopback port 55432 or Docker available; `pnpm db:setup` prepares both databases without starting development. To begin again with an empty development database, stop `pnpm dev` and run `pnpm db:setup --fresh`: it deletes the data there and leaves the test database alone.

```sh
pnpm test
pnpm ready
```

Tests read `TEST_DATABASE_URL` from `.env.local`, whether `pnpm test`, `pnpm vitest` or an editor starts them. Use a dedicated database on localhost or 127.0.0.1, port 55432 for development or 5432 for CI, whose role can create disposable databases. A story file that is given a remote host or a redirecting connection parameter fails before it connects. Without it, each PostgreSQL story kit skips and prints one line such as `app skipped: set TEST_DATABASE_URL to run it against PostgreSQL`; when `CI` is set, a missing URL fails the run instead. The app starts with about one story for each thing a person does in it, such as resetting a password, deleting an account or editing a note on two devices, each against the real host and PostgreSQL. They are models for your own; the framework's behavior is proven in its packages, so an app does not test it again. The foundation’s story kits live in `src/test-support`, the notes module’s in `src/modules/notes/test-support`. Extend those kits for new features. Start the web server or the worker from `{ ...app, replacements }` to supply fake services over the real ones, for example `Layer.succeed(JobsClientFactory, testing.clientFactory)`, with `JobsClientFactory` from `@shivaedev/jobs/server/JobsClientFactory.ts`, for the queue client factory. The host and the worker each build their own jobs client, so give each its own `makePgBossTesting()` controller and leave its `clock` option out, except in a worker whose story [waits for a delayed job](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md#time-passed). `pnpm ready` runs the same peer, lint, typecheck, build and test commands as `.github/workflows/ci.yml`. Use `pnpm lint` to check the code and `pnpm format` to apply formatting and fixes.

In CI, `pnpm ready --coverage` also measures how much of the code the tests run. Each run keeps the report and the test results for 14 days as the artifact `coverage-tests`, also when a test failed.

The app depends on [`@shivaedev/platform`](https://github.com/ShivaeDev/platform/tree/main/packages/platform#readme), which brings every runtime piece of the framework, and on `@shivaedev/test-story`, `@shivaedev/test-kits` and `@shivaedev/quality` for development. Import each piece by its own name, such as `@shivaedev/sql/repository.ts`, without listing it in `package.json`; `publicHoistPattern` in `pnpm-workspace.yaml` makes the pieces resolvable, and `pnpm lint` rejects a piece listed beside the entry point that brings it.

Published framework versions are pinned in the `framework` catalog of `pnpm-workspace.yaml`; `package.json` refers to them with `catalog:framework`. The catalog holds only the pieces this app refers to; `pnpm add --save-catalog-name=framework @shivaedev/webhooks` adds another one, here `webhooks`. Leave the option out for a package that is not from Platform. `create-app update` raises these pins and removes the ones nothing refers to, and `pnpm lint` reports an unused entry in any catalog. Keep dependency pins in their catalogs when upgrading.

Fix every Quality finding you can before recording debt. Run `pnpm baseline write` to record every current finding, or add repeated `--rule <id>` options to select rules. The output names rules and counts, marking rules absent from the previous baseline as new. Review each case of those new rules and report any misread to Platform with the file, lines and what Quality would need instead of leaving it as debt. After repairs, run `pnpm baseline tighten` for changed files or `pnpm baseline prune` for every entry. Commit checks and CI still reject findings the baseline does not cover.

With a clean Git working tree, run `pnpm dlx @shivaedev/create-app@latest update` from this app to merge later template changes while preserving your edits and deleted files. Review the changes and any listed Git conflicts, run `pnpm install`, and commit them yourself; `.create-app.json` records the generator version after a successful merge.

### Auth schema changes

Numbered auth migrations contain frozen SQL. After changing `AppAuth`'s options in `src/server/AppAuth.ts` or its default role, follow identity's [frozen migration workflow](https://github.com/ShivaeDev/platform/tree/main/packages/identity#change-your-auth-options-later): apply the existing migrations to a disposable PostgreSQL database, generate the next module with `node src/server/main.ts auth-migration`, then review and commit its SQL. Run `pnpm migrate` to apply it. Keep earlier migrations unchanged.

The account data story compares the migrated database with `AppAuth`, so a schema change that no migration makes fails with its name. The same story fails when a table refers to a person and no export or account deletion reaches it. A migration calling Better Auth's `getMigrations` or identity's `migrateBetterAuth` live is not frozen; option changes and Better Auth upgrades can change its DDL.

## Build and deploy

Choose your PostgreSQL server settings in `src/server/postgresSettings.ts`. The starting preset uses `shared_buffers=32MB`, `max_connections=50`, `jit=off` and `idle_in_transaction_session_timeout=10min`; tune it for your workload and memory budget. Migration, web and worker startup apply it on Railway, and leave a local PostgreSQL as it is. Restart PostgreSQL when startup logs pending changes to `shared_buffers` or `max_connections`.

```sh
pnpm build
pnpm migrate
pnpm start
```

`pnpm build` writes `src/generated` before it bundles the client. A production install (`pnpm install --prod --frozen-lockfile`) leaves out `@shivaedev/build`, and pnpm skips `prepare` there, so the install succeeds without the generator and leaves `src/generated` as the build wrote it. The built server serves the UI, authentication and RPC on port 3000 by default. Run `pnpm worker` as a separate process for background jobs and queued auth email delivery. Set `DATABASE_URL` on both processes; `pnpm migrate` needs only this variable. On web, also set a random `BETTER_AUTH_SECRET` of at least 32 characters. Set `PUBLIC_URL` to your public app URL on web; in a deployment, which is any `NODE_ENV` other than `development` or `test`, unset included, web and `pnpm admin:create` refuse to start without it, because auth trusts that origin and the links in auth emails point to it. For web in a container, use `HOST=0.0.0.0` and the host's `PORT`.

In a deployment, which is any `NODE_ENV` other than `development` or `test`, unset included, the worker sends auth emails through Resend. Configure these worker variables before deploying:

| Variable         | Value                                                                               |
| ---------------- | ----------------------------------------------------------------------------------- |
| `DATABASE_URL`   | The same PostgreSQL connection URL as web.                                          |
| `RESEND_API_KEY` | Your Resend API key, kept in the host's secret settings.                            |
| `EMAIL_FROM`     | A sender on your verified Resend domain, such as `Accounts <accounts@example.com>`. |
| `PUBLIC_URL`     | The same public app URL as web. The links in emails start with it.                  |

Every mail shows the name, icon and colours in [`src/server/mailLook.ts`](src/server/mailLook.ts). Put your own there, and replace `public/app-icon.png` with your icon as a square PNG.

Production worker startup fails with a typed configuration error naming `RESEND_API_KEY`, `EMAIL_FROM` or `PUBLIC_URL` when one is missing. Development logs rendered emails without Resend credentials. `.railway/railway.ts` composes `@shivaedev/deploy` for web migrations, proxy settings and worker draining. The database supplies `DATABASE_URL`; web listens on `HOST=0.0.0.0`, and Railway supplies `PORT`. Create these required shared variables before the first plan/apply:

| Shared variable      | Used by     | Value                                                                   |
| -------------------- | ----------- | ----------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET` | web         | At least 32 random characters; generate with `openssl rand -base64 32`. |
| `EMAIL_FROM`         | worker      | A sender on your verified Resend domain.                                |
| `PUBLIC_URL`         | web, worker | Your public HTTPS app URL.                                              |
| `RESEND_API_KEY`     | worker      | Your Resend API key.                                                    |

`AppAuth` names Google as a way to sign in, and the button shows once the web server has `GOOGLE_SIGN_IN_CLIENT_ID` and `GOOGLE_SIGN_IN_CLIENT_SECRET`: [Sign in with Google](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/google.md) says where they come from.

Railway works out of the box: `.railway/railway.ts` supplies `TRUSTED_PROXY=100.64.0.0/10` and `AUTH_CLIENT_IP_HEADER=x-real-ip` through `@shivaedev/deploy`. `TRUSTED_PROXY` selects the peers allowed to supply forwarded client IPs and the HTTPS authority used by RPC origin checks; an HTTPS `PUBLIC_URL` selects secure session cookies. On other hosts, set `TRUSTED_PROXY` to your proxy's peer IP addresses or CIDR ranges. A session host bound to a non-loopback address refuses to boot without this setting, with a typed `TrustedProxyRequired` error explaining how to set it. Local loopback development keeps working without it.

`.railway/railway.ts` defines the PostgreSQL, web and worker services for Railway. Follow [Put your app on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md) for the first deploy, and run its plan and apply steps again after each change in `.railway`. The [framework docs](https://github.com/ShivaeDev/platform/blob/main/docs/framework/README.md) explain the design boundaries.

## Administer the app

Open `/admin` or `/admin/jobs` on the app host (port 3000 locally, or through Vite on port 5173) for health, queue counts, paginated failed and dead-lettered jobs, and job detail. They are ready pages of [`@shivaedev/admin`](https://github.com/ShivaeDev/platform/tree/main/packages/admin) and use the existing `/rpc` transport and session-owned atoms. Vite serves the React routes and proxies their RPC calls to the app host. An owner can also retry a failed job there; the admin role reads the page and lacks `jobs.retry`. `/admin/notes` is an example app page with note statistics across all users. The pages require `jobs.read` and `notes.statistics.read`; client routes use the same grants, and a viewer without them sees the not-found page.

After `pnpm migrate`, create an owner:

```sh
ADMIN_EMAIL=operator@example.com ADMIN_PASSWORD='a-long-unique-password' pnpm admin:create
```

The command uses the server's `DATABASE_URL`, `BETTER_AUTH_SECRET` and `PUBLIC_URL`; `ADMIN_NAME` defaults to `Administrator`. Running it again for an existing email keeps that account and its password. Sign in with those credentials, then visit `/admin/jobs`.

An `admin/` path segment marks admin-only code. Put a wholly admin-only feature under `src/modules/admin/<name>`. Admin tools for a member feature stay in that module: browser-safe declarations in `admin/`, reads and handlers in `server/admin/`, and bindings and views in `client/admin/`. Each module reads only its own tables; compose its exposed operations when another module needs its data. Permissions enforce access.

To add a page, follow the note-statistics pattern (included with the notes example): write its operations once in a module such as `<module>/admin/Statistics.ts` whose `middleware` names the permission, name that module in the `admin` list of `<module>/server/registration.ts`, and give it an address, a title and a screen with `adminScreen` in `<module>/client/admin/statisticsScreen.tsx`. `pnpm generate` finds the exported screen. The all-user read is the operation in `<module>/server/admin/Read.ts`, inside the module that owns the notes table. Views live outside the stock shadcn folder and upgrade through create-app's three-way updater. To let a role retry failed jobs and run schedules, add `RetryJobs` from `@shivaedev/admin/permissions.ts` to it in `src/roles`.

`/admin/errors` lists what the app logged with `Effect.logError` and what crashed, for callers with `errors.read`. The worker mails each new error to them.

`/admin/users` lists names, email addresses, roles and sign-up times for callers with `users.read`, and with `usage.read` also when each person was last active and how much they use. `/admin/overview` sums that up for the whole app. On a person's page, callers with `roles.assign` choose each user's single role from the code-defined role set; the server refuses to remove its final role assigner. The bootstrap command creates an `owner` with all admin domain permissions. Existing apps receive the route wiring through the create-app updater; migrate stored comma-separated roles to one declared role string before starting the new app. Role changes emit actor and timestamp logs through Effect and invalidate the user list after commit. This app disables Better Auth's browser endpoints for setting roles, updating users and creating users so role writes use the guarded native contract; the server-side bootstrap API remains available.

## Look at the running app

With `pnpm dev` running, use `pnpm browser-check --page / --text "Sign in"` for a local screenshot and smoke check. It installs Chromium on the first run and reuses the cached browser after that; `pnpm install` never downloads browsers. Screenshots stay in the git-ignored `.browser-check/` folder. For an existing test user, set `BROWSER_CHECK_EMAIL` and `BROWSER_CHECK_PASSWORD` in your shell, then choose the page and visible text to check. See [browser-check](https://github.com/ShivaeDev/platform/tree/main/packages/browser-check#readme) for options.

End-to-end browser tests do not belong in an app's CI because they cost CI minutes on private repositories. Stories prove behavior; browser check is for looking at the app locally. It is opt-in and stays out of CI and `pnpm ready`.
