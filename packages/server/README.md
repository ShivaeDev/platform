# @shivaedev/server

Runs an Effect app: it serves the app's calls, live queries and pages from one address, runs its jobs, asks who is calling, and keeps secrets out of the logs. When it is told to stop, it lets open requests and jobs finish first.

## Start your app

Describe the app once, in a file that starts nothing:

```ts
// app.ts
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { notes } from "./notes/registration.ts";

export const app = {
	database: {},
	modules: appModules([notes]),
} satisfies AppDescription;
```

What only the web server has, such as the sign-in and the pages, goes into an Effect of its own. It runs when the database is open, so it can use the services of your modules:

```ts
// web.ts
import { Effect } from "effect";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import type { WebOptions } from "@shivaedev/server/WebOptions.ts";
import { AppAuth } from "./AppAuth.ts";

export const web = Effect.gen(function* () {
	const { routes, sessions } = yield* betterAuthMount(AppAuth);
	return {
		assets: { root: "dist" },
		routes,
		sessions,
	} satisfies WebOptions;
});
```

One more file starts all of it. It is the only one that runs, so this is also where TypeScript says which service, session or job your app lacks:

```ts
// src/server/main.ts
import { appCommands } from "@shivaedev/server/adapters/appCommands.ts";

appCommands({
	app: () => import("./app.ts"),
	web: () => import("./web.ts"),
});
```

| `node src/server/main.ts …` | What it does                                                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `migrate`                   | Applies the migrations and ends.                                                                                                                                         |
| `start`                     | Runs the web server. It does not start while migrations are missing, and names them.                                                                                     |
| `worker`                    | Runs the [jobs](#run-your-jobs), and waits up to five minutes for missing migrations.                                                                                    |
| `setup`                     | Creates the local databases that `DATABASE_URL` and `TEST_DATABASE_URL` name.                                                                                            |
| `seed`                      | Applies the migrations and runs your [seed](https://github.com/ShivaeDev/platform/tree/main/packages/identity#readme). Name its file: `seed: () => import("./seed.ts")`. |
| `admin`                     | Makes the [first owner](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles). Name the role: `admin: Owner.name`.                        |
| `auth-migration`            | Prints a [migration for the sign-in](https://github.com/ShivaeDev/platform/tree/main/packages/identity#add-sign-in-to-your-app).                                         |

Without a command it lists those your app has. Each reads `.env.local` first, if there is one; a variable that is set already keeps its value.

Run the migration first, with `DATABASE_URL` set to a database that exists. In an app from the starter, that is `pnpm build && pnpm migrate && pnpm start`. To try this on your own machine, set `PUBLIC_URL=http://127.0.0.1:3000` for `pnpm start`: without `NODE_ENV=development` the app counts as deployed and has to know its address. The web server then answers on `http://127.0.0.1:3000`, or where `HOST` and `PORT` say. A setting that is missing or wrong stops the start with one line that names it.

If your app reads settings of its own, read them in a Layer and give it to the description as `preflight`. A wrong one then stops the start before the database is touched. The migration does not read it, so it runs with `DATABASE_URL` alone. For a default of your own, such as the port, add `ConfigProvider.layerAdd(ConfigProvider.fromUnknown({ PORT: "4000" }))` to it.

## Put your modules in

Each part of the app says in one place what it brings:

```ts
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { Notes } from "./Notes.ts";
import { NotesRepository } from "./Repository.ts";

export const notes = {
	migrations: migrationsIn(import.meta.dirname),
	module: Notes,
	services: NotesRepository.layer,
} satisfies AppModule;
```

`Notes` is what [`defineModule`](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme) returned, and `migrationsIn` reads the `migrations` folder beside the file. The numbers of the migrations count through the whole app. Leave out what a module does not have, and add what else it brings:

| Field                 | What it brings                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ports`               | services from outside that a test may want to replace                                                                                               |
| `admin`               | what a package has for the [admin area](https://github.com/ShivaeDev/platform/tree/main/packages/admin#readme) beside its `module`                  |
| `jobs`, `retiredJobs` | its [jobs](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#connect-the-jobs-to-the-app)                                               |
| `accountHandOver`     | what happens to shared data [before an account is deleted](https://github.com/ShivaeDev/platform/tree/main/packages/identity/docs/personal-data.md) |
| `group`, `handlers`   | operations that you serve by hand, in place of `module`                                                                                             |

Write `satisfies AppModule`, not `: AppModule`. Then the compiler tells you when a module uses a service that no part of the app provides. With [`@shivaedev/build`](https://github.com/ShivaeDev/platform/tree/main/packages/build#the-servers-module-list) you need no list either, and leave out `module`: whatever module a file of your app exports is served.

## Run your jobs

Say in the description where the jobs run:

```ts
export const app = {
	auth: AppAuth,
	database: {},
	jobs: { runIn: "worker", services: mailerLayer(mailLook) },
	modules: appModules([notes]),
} satisfies AppDescription;
```

With `"worker"`, the web server only adds jobs, and the worker does them. With `"web"`, the web server does both and you need no worker. `services` holds what the jobs alone need, here the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme). The host connects to [pg-boss](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#connect-the-jobs-to-the-app) in the app's own database, and your migration step makes and upgrades its tables. Every day at midnight UTC it erases for good what people deleted 30 days ago, in the tables that [keep deleted rows](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/recently-deleted.md).

| In `jobs`        | What it decides                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| `schema`         | The PostgreSQL schema of the tables, `pgboss` without it. Change it later and the waiting jobs stay in the old one. |
| `maxConnections` | The most connections each process opens for its jobs, beside those of `database.maxConnections`.                    |

`auth` is your [sign-in](https://github.com/ShivaeDev/platform/tree/main/packages/identity#add-sign-in-to-your-app). With it, the sessions that have expired are deleted every day at midnight UTC, and the [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#readme) shows this as **Sweep expired auth sessions**. If strangers may [try your app](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md), those who came a day ago are erased every hour. When your sign-in has roles, the host also serves the [ready pages of the admin area](https://github.com/ShivaeDev/platform/tree/main/packages/admin#readme). Leave `auth` out if your app has no Better Auth.

`auth` is a plain value, so a secret from the settings goes in where you mount the sign-in:

```ts
const options = { ...AppAuth.options, socialProviders: { github: { clientId, clientSecret } } };
const { routes, sessions } = yield* betterAuthMount({ ...AppAuth, options });
```

Keep your table names and the Better Auth plugins that add columns to the user in `AppAuth` itself, because the pages read them there.

At a deployment, a new release takes over the jobs only when the old one has finished its own. [Deploying](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/deploying.md#jobs-and-releases) shows what that needs.

## Decide who gets in

The `sessions` that `web` returns are the app's sign-in, and the server asks them for every call and every open page. What a person may read is decided by the [`readPolicy`](https://github.com/ShivaeDev/platform/tree/main/packages/contract#decide-who-may-read) of each query, and what they may change by the [checks in each command](https://github.com/ShivaeDev/platform/tree/main/packages/contract#write-a-command).

| Who is calling                                                                                | What happens                                                                                                                 |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| a page of the app                                                                             | It comes in with its cookie.                                                                                                 |
| a visitor who is not signed in                                                                | They reach only modules with `MaybeAuthenticated`. There a query asks its policy, and a command runs unless it refuses them. |
| a page at another address of yours that you listed                                            | It comes in with its cookie.                                                                                                 |
| your [app on a phone](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme) | It comes in with its token, and never with a cookie.                                                                         |
| any other site                                                                                | It is refused before anything of the app runs, also with your user's cookie.                                                 |
| somebody who has signed out                                                                   | Their open pages keep what is on the screen and get nothing newer.                                                           |

You list your other addresses once, where you [mount the sign-in](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/other-origins.md), and the calls, the sign-in and your own routes all follow that list:

```ts
const mounted = yield* betterAuthMount(AppAuth, {
	origin: { allow: ["https://desk.example.com"], missing: "allow", sameOrigin: true },
});
```

A page there calls with `credentials: "include"`. If it is not under the same domain as the app, its cookies also need `SameSite=None; Secure`, and some browsers still block them.

The app answers only the machine it runs on, until you put a proxy before it. [Deploying](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/deploying.md#put-it-behind-a-proxy) shows what both need.

## Serve your pages

Name the folder that `vite build` writes in what `web` returns:

```ts
assets: { root: "dist" },
```

An address that is no file opens the app, so a link to `/notes/42` works. A new release shows at once: the browser asks for pages again each time, and keeps forever only the files in `assets/` that carry a hash in their name. A browser that reads brotli gets the smaller copy that `vite build` puts beside each script and style. Another site cannot show your pages in a frame.

[Marketing pages](https://github.com/ShivaeDev/platform/tree/main/packages/build#prerendered-marketing-pages) that the build wrote are served at their own addresses. At `/`, at an invitation and at a page for visitors such as `/sign-up`, a visitor sees the page that the build wrote and somebody who is signed in sees the app. A page for visitors with more in its search than `returnTo`, such as `/reset-password?token=…`, is always the app, because the build knows no token. Any other address without a file gets the app, also when a chat asks for it to draw a preview. A missing file, and a missing address under `/api/` or `/.well-known/`, is a 404. The host puts `PUBLIC_URL` into their links and pictures, and answers `/sitemap.xml` and `/robots.txt` with what the build wrote.

People with an open tab [learn of a new version](https://github.com/ShivaeDev/platform/tree/main/packages/react#after-a-deployment) by themselves.

If people also type `example.com` for `www.example.com`, list it, and they are led to the same page at `PUBLIC_URL`:

```ts
aliasHosts: ["example.com"],
```

## Add a route of your own

If the data can go through an [operation](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme), use one. A download, a feed or a library's own API is a route beside your operations. `httpRoute` takes the method, the address and the handler of Effect's `HttpRouter.add`, and before the handler who may call it:

```ts
import { Effect } from "effect";
import { HttpServerResponse } from "effect/http";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { httpRoute } from "@shivaedev/identity/server/httpRoute.ts";

export const ordersCsv = httpRoute(
	"GET",
	"/api/orders.csv",
	"signedIn",
	Effect.gen(function* () {
		const { id } = yield* SessionUser;
		return HttpServerResponse.text(yield* ordersAsCsv(id), { contentType: "text/csv" });
	}),
);
```

| Who                                                                                                                               | Who gets in                                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `"signedIn"`                                                                                                                      | Everybody with an account. The handler finds the caller in `SessionUser`.                                                  |
| `ReadOrders`, a [permission](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something) | People who have it, also those who may read only their own orders. `ReadOrders.any` lets in only who may read everybody's. |
| `"anybody"`                                                                                                                       | The whole internet. For a link in a mail or a call from another service, the handler checks the code itself.               |

On a route that isn't for anybody, somebody who isn't signed in gets 401, and somebody without the permission, or a page of another site, gets 403. Return the route from `web` as `routes`, and several with `Layer.mergeAll`. Start the address with `/api/`, because `pnpm dev` answers most others with your page. Give each method its own route. A `GET` only reads, because a link on another site can open it as the person who clicks.

- **Refuse** with an error from `@shivaedev/errors/taxonomy.ts`: `new NotFound({ message: "No such order" })` answers 404, and the caller reads the message. A value that doesn't fit its Schema answers an empty 400 by itself, and the log says why.
- **Read a body** with [`readBoundedBody`](https://github.com/ShivaeDev/platform/tree/main/packages/http#read-a-request-body), which also says how to allow a larger one.
- **Services:** the handler can use those of your modules. Give it another one with `.pipe(HttpRouter.provideRequest(OrdersLive))`. `Layer.provide` doesn't reach a handler. What a stream needs while it is sent belongs to the stream, with `Stream.provide(OrdersLive)`.
- **A code in the address**, such as `/api/calendar/:code`, stays out of the log and the traces.
- **No cache keeps an answer** unless you set `cache-control`, and HTML or SVG runs no scripts, because an upload could bring some. A page of your own sets the header `content-security-policy`, such as `script-src 'self' 'unsafe-inline'`.
- **A route that visitors open too** is for `"anybody"`, and asks `resolveSession(headers, "GET /api/me")` from `@shivaedev/identity/server/session.ts` who is there. It answers an `Option` of `{ user }`.
- **A page of another site** can read the answer of a route for `"anybody"` when the handler ends in `.pipe(HttpMiddleware.cors())`. It sends JSON as `text/plain`, because the host refuses the question that a browser asks before `application/json`.

Link to a download with `<a href="/api/orders.csv" download>`. Without `download`, somebody whose session has ended leaves your app for a page of JSON. An installed app signs in without a cookie, so there fetch the file with `hostFetch` from `@shivaedev/contract/adapters/hostFetch.ts`.

For the signed calls of a service such as Stripe or GitHub, use [`webhookRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme). A library that brings a Fetch handler becomes a handler with [`fetchRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/http#serve-a-librarys-fetch-handler), and an agent with [`agentRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/http#answer-with-an-agent).

### What a link to a page shows

Somebody pastes the link to an event into a chat. The chat shows your app's name, because it does not run your app and so never reads the event. `linkPreview` gives such a page a name and a description of its own:

```ts
import { Effect, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { linkPreview } from "@shivaedev/server/linkPreview.ts";

export const eventPreview = linkPreview(
	"/events/:id",
	Effect.gen(function* () {
		const { id } = yield* HttpRouter.schemaPathParams(Schema.Struct({ id: Schema.FiniteFromString }));
		const event = yield* publishedEvent(id);
		return { title: event.title, description: event.place };
	}),
);
```

`publishedEvent` is your function. The chat shows your app's picture beside the words. For an event with a photo, return `picture` too, the address of a picture in your app, such as `` `${PHOTOS_PATH}/${event.photoId}` `` for one of [`@shivaedev/photos`](https://github.com/ShivaeDev/platform/tree/main/packages/photos#readme). The chat opens it as a visitor, so such a photo must be one of those that `forEverybody` names.

Return `eventPreview` among the `routes`. People still get the app at this address, and what is not there or fails shows the app's own preview. Give the address a first part of its own, such as `/events/`, because `/:club` would also answer for `/about`, the icons and `/service-worker.js`.

**Everybody with the link sees the preview, signed in or not,** so give one only to a page that everybody may open. If some events at the address are only for members, fail with `NotFound` for those. It stays quiet, while `Forbidden` is logged as an error at each opening. `pnpm dev` does not show it: run `pnpm build`, then `pnpm start`.

## Limit what people send

A call may be 1 MiB large. Give `webHost` a `maxBodySize` in bytes to allow more or less. The same limit holds for a body that `fetchRoute` or `readBoundedBody` reads. A call that is too large never reaches your code. A large call may take its time on a slow phone connection: while it arrives, the host tells the page every two seconds that it is still there, so the page keeps the connection open.

**On an open page, one message that is too large closes the connection.** Everything that page is waiting for fails with it, so send large files to a route of your own.

## Show changes as they happen

An open page shows what somebody else saves, also when they saved it through another process of the app. The repositories announce each committed change, and the server asks the page's query again with that person's current rights. You write nothing for it. [Live updates](https://github.com/ShivaeDev/platform/blob/main/packages/contract/docs/live-updates.md) says what a change costs and what to do when a list stays old.

This needs one connection that stays open, so `DATABASE_URL` must lead to PostgreSQL itself or to a pooler in session mode. **With a pooler in transaction mode, such as PgBouncer, the app starts, but no page ever hears of a change and nothing reports it.** When the connection is lost, the server listens again within seconds and lets every open page read again.

A query can also show who has the app open. It follows by itself when somebody comes or leaves:

```ts
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";

const pages = yield* (yield* LiveServer).whoIsHere();
```

Each page has the `personId` of whoever is signed in there, and none for a visitor. It counts the pages of this process, so an app with several web servers sees only its own part.

## When somebody leaves in the middle

If the browser goes away or stops a call, the server stops working on it: an open transaction is rolled back and its connection is free again. Once the transaction is committed, nothing is undone, and the browser may never hear that it worked. A command that also does something outside the database, such as a payment, must therefore notice when it is sent a second time. Not every proxy passes on that a browser has gone, so try it with yours.

## Make a code that nobody can guess

The server and the worker bring `SecureRandom`, `Digest` and `Mac` from `effect/crypto` for invite codes, hashes and signatures. Effect's own `Random` can be guessed.

```ts
import { Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Hex from "effect/encoding/Hex";

const inviteCode = Effect.gen(function* () {
	const random = yield* SecureRandom.SecureRandom;
	return Hex.encode(yield* random.randomBytes(8));
});
```

In a story it starts from the same seed each time, so the story can expect the exact code.

## Find out what went wrong

| You look for                        | Where it is                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| whether the app is well             | `GET /health` answers 200 when the database answers within two seconds, and 503 otherwise.                                                                                                                                                                                                                                                  |
| what fails, and how often           | The [Errors page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#hear-of-an-error) of the admin area lists every error that the web server or the worker logs, and a mail tells you of each new one.                                                                                                                        |
| a call that failed                  | The log says `RPC failure` when it was refused and `RPC defect` when it crashed or its answer did not fit its schema, with a `requestId`.                                                                                                                                                                                                   |
| a request that got a 403            | A warning `Refused a request` names the page it came from and the reason, such as a proxy that `TRUSTED_PROXY` does not name. A call without the permission counts as a failed call.                                                                                                                                                        |
| a request to your own route         | One line `HTTP request` with its route, status and duration. When the route failed or its download broke off, `Route defect` with the same `requestId` has the reason. A value that didn't fit its Schema is `Route could not read a value`. A database or service that is away for a moment is the warning `Route infrastructure failure`. |
| a call that is slow, or what it did | Its [trace](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/traces.md): on your machine in a file, on Railway in the dashboard, elsewhere in a collector that you name.                                                                                                                                                |
| everything is slow or hangs         | PostgreSQL's log, on Railway in the database's service, names each query that took over a second or waited that long for a lock, without its values. A new app sets this in `postgresSettings`.                                                                                                                                             |
| an error in a browser               | The log, the Errors page and the trace, once your client reports it as below. They name the source file and line.                                                                                                                                                                                                                           |

The person sees none of the cause. A crash tells them `Something went wrong. Try again.`, and a database that is away `The service is unavailable. Try again later.`. Say it in your app's own words with `wording`:

```ts
modules: appModules([notes, tasks], {
	wording: {
		message: "Notes hit an unexpected problem.",
		unavailable: "Notes couldn't read or save just now. Try again in a minute.",
	},
}),
```

Wording belongs there and nowhere else. A `BoundaryWording` that you provide beside the handlers is not read.

[A client started with `startClient`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/watch-the-app.md) sends the errors in people's browsers. The server logs each one, with the id of the person if they are signed in. It also adds what the browser did to the trace. Both work on pages that need no sign-in as well.

## Keep secrets out of the logs

Passwords, tokens, cookies and addresses with credentials are covered in everything that the app logs, traces or reports. So are the ids in a request's path. Your own secrets need a mark, once, on the field:

```ts
const Contact = Schema.Struct({
	name: Schema.String,
	deliveryAddress: Schema.String.annotate({ sensitive: true }),
});
```

A mark on a repository's model holds in the whole app, and one on an operation's Schema holds for that operation. The person still gets the value in the answer; only a refusal or an error that carries the field shows `<redacted>`. Name what has no Schema of yours, such as a field of another company's API, in the description:

```ts
sensitiveKeys: ["customerReference"],
```

An answer is never logged, marked or not, as long as your own code does not put it into an error.

**Names are covered, not sentences.** `Effect.log("Sent to " + address)` shows the address. Log it as a field: `Effect.log("Sent").pipe(Effect.annotateLogs({ deliveryAddress }))`.

An operation in which the same name is secret in one place and public in another stops the start, and the error names both.

## Develop on your machine

`shivaedev-build dev`, which is `pnpm dev` in an app from the starter, [prepares PostgreSQL, migrates and starts everything](https://github.com/ShivaeDev/platform/blob/main/packages/build/README.md#develop).

To start with an empty database, stop `pnpm dev` and run `pnpm db:setup --fresh`. **It deletes the data in your local database without asking.** The test database stays, and a database on another machine is refused.

To open the app on your phone, start it at your computer's address in your home network:

```sh
PUBLIC_URL=http://192.168.1.20:5173 pnpm dev
```

Everybody in that network can then open the app and Vite's copy of its source, so do this only at home. Your own browser uses that address too.

A tool that runs only beside its user, with no database or no sign-in, is described in [Apps for your own machine](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/on-your-own-machine.md).

## Test it

A story starts the real app with a [database of its own](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-apps-database) and calls it as a person would. Give `startedHost` your app, with `replacements` for what it must not reach:

```ts
import { startedHost } from "@shivaedev/test-kits/host/started.ts";

const host = yield* startedHost(app, web, { replacements: Layer.succeed(Weather, fakeWeather) });
const visitor = yield* host.visitor();
```

[test-kits](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app) shows how to change its settings and how to put it behind a proxy.

## Install

An application on `@shivaedev/platform` already has it. Another one adds it with:

```sh
pnpm add @shivaedev/server @effect/platform-node @effect/sql-pg effect
```

It needs Node.js 24 or later. An app without a database can leave out `@effect/sql-pg`.
