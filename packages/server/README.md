# @shivaedev/server

Runs an Effect app: it serves the app's calls, live queries and pages from one address and runs its jobs. When it is told to stop, it lets open requests and jobs finish first.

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

Without a command it lists the ones your app has. Run `migrate` before the first `start`; in an app from the starter that is `pnpm build && pnpm migrate && pnpm start`. Without `NODE_ENV=development` the app counts as deployed and has to know its address, so set `PUBLIC_URL=http://127.0.0.1:3000` to try `start` on your own machine.

Settings of your own go into a Layer that reads them, and the description takes it as `preflight`. A wrong one then stops the start before the database is touched.

## Put your modules in

Each part of the app says in one place what it brings:

```ts
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { NotesRepository } from "./Repository.ts";

export const notes = {
	migrations: migrationsIn(import.meta.dirname),
	services: NotesRepository.layer,
} satisfies AppModule;
```

With [`@shivaedev/build`](https://github.com/ShivaeDev/platform/tree/main/packages/build#the-servers-module-list), as in every new app, that is all: the operations are served because a file exports their module, and no list names the registration. Without it, add `module: Notes` and name the registration in `appModules`. The numbers of the migrations count through the whole app.

Services from outside that a test may want to replace go into `ports`. Write `satisfies AppModule`, not `: AppModule`, so that the compiler still sees which services are missing.

## Run your jobs

```ts
export const app = {
	auth: AppAuth,
	database: {},
	jobs: { runIn: "worker", services: mailerLayer(mailLook) },
	modules: appModules([notes]),
} satisfies AppDescription;
```

With `"worker"`, a second process does the jobs, and a slow one never holds up a page. With `"web"`, the web server does them too, and you pay for one process. `services` holds what the jobs alone need, here the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme). Jobs that wait stay behind when you change `schema` later.

`auth` is your [sign-in](https://github.com/ShivaeDev/platform/tree/main/packages/identity#add-sign-in-to-your-app). It is a plain value, so a secret from the settings goes in where you mount the sign-in:

```ts
const options = { ...AppAuth.options, socialProviders: { github: { clientId, clientSecret } } };
const { routes, sessions } = yield* betterAuthMount({ ...AppAuth, options });
```

Keep your table names and the Better Auth plugins that add columns to the user in `AppAuth` itself, because the jobs and the admin pages read them there.

[Deploying](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/deploying.md#jobs-and-releases) shows what a new release needs to take over the jobs.

## Decide who gets in

The `sessions` that `web` returns are asked for every call and every open page. What a person may read is decided by the [`readPolicy`](https://github.com/ShivaeDev/platform/tree/main/packages/contract#decide-who-may-read) of each query, and what they may change by the [checks in each command](https://github.com/ShivaeDev/platform/tree/main/packages/contract#write-a-command). Pages of another site are refused, also with your user's cookie. If you have pages at a second address, [list it](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/other-origins.md) where you mount the sign-in.

## Serve your pages

`assets: { root: "dist" }` in what `web` returns is the folder that `vite build` writes. An address that is no file opens the app, so a link to `/notes/42` works. If people also type `example.com` for `www.example.com`, add `aliasHosts: ["example.com"]`, and they are led to the same page at `PUBLIC_URL`.

The [landing page and other prerendered pages](https://github.com/ShivaeDev/platform/tree/main/packages/build#prerendered-marketing-pages) show to visitors; somebody who is signed in sees the app at the same address. A page for everybody can have [a preview of its own](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/link-previews.md) in a chat.

## Add a route of your own

If the data can go through an [operation](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme), use one. A download, a feed or a library's own API is a route beside your operations, and says who may call it:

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

Return it from `web` as `routes`. [Routes of your own](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/own-routes.md) shows who can be let in, how to refuse, and what a download or a page of another site needs. The signed calls of a service such as Stripe go to a [`webhookRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme).

## Limit what people send

A call may be 1 MiB large, and `maxBodySize` in what `web` returns changes that. **On an open page, one message that is too large closes the connection,** and everything that page is waiting for fails with it. So send large files to a route of your own.

## Show changes as they happen

An open page shows what somebody else saves, and you write nothing for it. This needs one connection that stays open, so `DATABASE_URL` must lead to PostgreSQL itself or to a pooler in session mode. **With a pooler in transaction mode, such as PgBouncer, the app starts, but no page ever hears of a change and nothing reports it.** [Live updates](https://github.com/ShivaeDev/platform/blob/main/packages/contract/docs/live-updates.md) says what to do when a list stays old.

`(yield* LiveServer).whoIsHere()` from `@shivaedev/contract/live-server/service.ts` tells a query who has the app open, and the query follows when somebody comes or leaves. It counts the pages of its own process, so an app with several web servers sees only a part.

## When somebody leaves in the middle

If the browser goes away, the server stops working on the call and rolls an open transaction back. After the commit nothing is undone, and the browser may never hear that it worked. A command that also does something outside the database, such as a payment, must therefore notice when it is sent a second time.

## Make a code that nobody can guess

Effect's own `Random` can be guessed. For invite codes and private links take `SecureRandom` from `effect/crypto`, which the server and the worker provide:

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

| You look for                        | Where it is                                                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| whether the app is well             | `GET /health` answers 503 when the database does not.                                                                                            |
| what fails, and how often           | The [Errors page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#hear-of-an-error), also for errors in people's browsers.        |
| one failed call or request          | The log: `RPC failure` was refused, `RPC defect` or `Route defect` crashed, `Refused a request` says why a 403 was sent. Each has a `requestId`. |
| a call that is slow, or what it did | Its [trace](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/traces.md).                                                     |
| everything is slow or hangs         | PostgreSQL's log names each query that took over a second or waited that long for a lock.                                                        |

The person reads only `Something went wrong. Try again.` or that the service is unavailable. Your own words for both go into `appModules(modules, { wording: { message, unavailable } })`.

## Keep secrets out of the logs

Passwords, tokens, cookies and the ids in a request's path are covered in everything that the app logs, traces or reports. Your own secrets need a mark, once, on the field:

```ts
const Contact = Schema.Struct({
	name: Schema.String,
	deliveryAddress: Schema.String.annotate({ sensitive: true }),
});
```

A mark on a repository's model holds in the whole app, and one on an operation's Schema holds for that operation. The person still gets the value in the answer. Name what has no Schema of yours, such as a field of another company's API, as `sensitiveKeys: ["customerReference"]` in the description.

**Names are covered, not sentences.** `Effect.log("Sent to " + address)` shows the address. Log it as a field: `Effect.log("Sent").pipe(Effect.annotateLogs({ deliveryAddress }))`.

## Develop on your machine

`pnpm dev` [prepares PostgreSQL, migrates and starts everything](https://github.com/ShivaeDev/platform/blob/main/packages/build/README.md#develop). To start with an empty database, stop it and run `pnpm db:setup --fresh`, **which deletes the data in your local database without asking.**

To open the app on your phone, start it at your computer's address, `PUBLIC_URL=http://192.168.1.20:5173 pnpm dev`. Everybody in that network can then open the app and its source, so do this only at home.

A tool that runs only beside its user needs [no database and no sign-in](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/on-your-own-machine.md).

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
