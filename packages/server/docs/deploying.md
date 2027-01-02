# Deploy an app

[`@shivaedev/deploy`](https://github.com/ShivaeDev/platform/tree/main/packages/deploy#readme) describes the app to Railway and sets most of this. Here is what the server itself needs, for when you change that description.

## Its settings

| Setting              | What to put there                                                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`       | The address of PostgreSQL, the same for the migration, the web server and a worker.                                                |
| `PUBLIC_URL`         | The address that people open, such as `https://app.example.com`. Signing in at any other address is refused, unless you listed it. |
| `BETTER_AUTH_SECRET` | A random text of at least 32 characters that signs the sessions                                                                    |

The process that runs the jobs also needs, if they send emails, the settings of the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#choose-the-mailer-by-environment).

## Migrate before the release

The web service runs `pnpm migrate` before the new release starts. If it fails, the old release stays. Neither the web server nor a worker ever migrates, so a release with a new migration does not start without this step.

`database.migrationsTable` names the table that lists the applied migrations. **Never change it in an app that is in use:** the next migration would run all of them again.

## Jobs and releases

During a deployment two releases run side by side. Each process reads its release from `RAILWAY_GIT_COMMIT_SHA`, which Railway sets, and only the newest release [takes jobs](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/stopping.md#hand-over-to-a-new-release).

Until the new worker has started, the old one also gets the jobs that the new web server enqueues. One whose payload it cannot read fails, is tried again and normally reaches the new worker. With the default retries that works for about 13 minutes; after that the job stays failed until somebody presses Retry on the Jobs page.

How much time a worker gets to finish is in [Stop and replace a worker](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/stopping.md).

## Set up PostgreSQL

`database.settings` in the description are settings of the database server, and the app writes them at its start on Railway:

```ts
database: {
	settings: {
		idle_in_transaction_session_timeout: "10min",
		jit: "off",
		shared_buffers: "32MB",
	},
},
```

Write each value as PostgreSQL shows it with `show`. Read the log after the deployment: it names each setting that waits for the next restart of PostgreSQL, and each one that could not be changed. On your own machine nothing is written.

**They hold for the whole server.** Apps that share one must agree on them.

`database.maxConnections` limits what one process opens for itself, 10 without it. One of these connections always listens for changes. The jobs have up to 10 of their own, which `jobs.maxConnections` limits.

**Leave `max_connections` at PostgreSQL's 100.** During a deployment the old and the new release run side by side, so a web server that runs the jobs may need 40 connections, and 80 with a worker beside it. When none is left, pages and sign-ins fail.
