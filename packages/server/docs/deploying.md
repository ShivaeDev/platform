# Deploy an app

On Railway, [`@shivaedev/deploy`](https://github.com/ShivaeDev/platform/tree/main/packages/deploy#readme) sets most of this. Elsewhere you set it yourself.

## Give it its settings

| Setting              | What to put there                                                                                                                              |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`       | The address of PostgreSQL, the same for the migration, the web server and the worker. Over an open network end it with `?sslmode=verify-full`. |
| `PUBLIC_URL`         | The address that people open, such as `https://app.example.com`. Signing in at any other address is refused, unless you listed it.             |
| `BETTER_AUTH_SECRET` | A random text of at least 32 characters that signs the sessions                                                                                |
| `PORT`               | The port, if it is not 3000                                                                                                                    |

The database must exist; the migration fills it but does not create it.

A worker that sends emails also needs the settings of the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#choose-the-mailer-by-environment).

## Put it behind a proxy

| Setting                 | What to put there                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `HOST`                  | `0.0.0.0`, so that a proxy on another computer reaches the app. Leave it out if the proxy runs on the same one. |
| `TRUSTED_PROXY`         | The addresses that the proxy calls from, such as `10.0.0.0/24`, separated by commas                             |
| `AUTH_CLIENT_IP_HEADER` | The header in which the proxy names the visitor's address, if it is not `X-Forwarded-For`                       |

An app with a sign-in is reached from other computers only through a proxy. **Whoever goes around the proxy gets the page, but every call is refused with 403,** and the page says that it cannot reach the server.

The proxy must set two headers itself, for WebSockets too, and pass `Origin` on:

| Header              | Its value                                                           |
| ------------------- | ------------------------------------------------------------------- |
| `X-Forwarded-Host`  | The host and port that the browser shows, such as `app.example.com` |
| `X-Forwarded-Proto` | `https` or `http`, never `wss` or `ws`                              |

**Everything in `TRUSTED_PROXY` is believed.** A computer in that range can claim to be any visitor, so name no more than the proxy.

Let the proxy or your hosting ask `GET /health` before it sends people to a new release.

## Migrate before the release

Run `pnpm migrate` as a step of the deployment, before the new release starts. If it fails, the old release stays. The web server and the worker never migrate, so without this step a release with a new migration does not start.

`database.migrationsTable` names the table that lists the applied migrations. **Never change it in an app that is in use:** the next migration would run all of them again.

## Jobs and releases

During a deployment two releases run side by side. Each process reads its release from `RAILWAY_GIT_COMMIT_SHA`, which Railway sets. **Elsewhere set it yourself, to one id for each release.** Then only the newest release [takes jobs](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/stopping.md#hand-over-to-a-new-release). Without it both do while both run, and nothing says so.

Until the new worker has started, the old one also gets the jobs that the new web server enqueues. One whose payload it cannot read fails, is tried again and normally reaches the new worker. With the default retries that works for about 13 minutes; after that the job stays failed until somebody presses Retry on the Jobs page.

The hosting must give a worker time to finish. How much is in [Stop and replace a worker](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/stopping.md).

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

Write each value as PostgreSQL shows it with `show`. Read the log after the deployment: it names each setting that waits for the next restart of PostgreSQL, and each one that could not be changed. On your own machine and on another host nothing is written.

**They hold for the whole server.** Apps that share one must agree on them.

`database.maxConnections` limits what one process opens for itself, 10 without it. One of these connections always listens for changes. The jobs have up to 10 of their own, which `jobs.maxConnections` limits.

**Leave `max_connections` at PostgreSQL's 100.** During a deployment the old and the new release run side by side, so a web server and a worker may need 80 connections. When none is left, pages and sign-ins fail.
