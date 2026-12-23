# @shivaedev/test-kits

Stories need an inbox, a signed-in person, a phone or a Discord server before they can begin. This package brings those outside parts as fakes that behave like the real thing, so the application under test keeps its real code.

## Why you want this

A story about notes should not begin with a sign-in form. One call in the kit gives it a person whose session the real host accepts:

```ts
const alice = yield* host.signedIn("alice", { role: "owner" });
const response = yield* alice.request("/notes");
```

Only what stands outside the application is fake. Its auth, its SQL, its RPC and its HTTP run for real.

## Which kit you need

Put a kit into the application's own story kit in `test-support/`, behind its traits and verbs; the [test-story guide](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md) explains how. Each one is an Effect to acquire in `create` or in a trait, unless its page says otherwise, and it closes with the story.

| Your story has                                                                   | Read                                                                                                    |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| The app on a database of its own                                                 | [The app's database](#the-apps-database)                                                                |
| The app itself, on your machine or behind a proxy                                | [The running app](#the-running-app)                                                                     |
| Somebody who is signed in, a sign-in through GitHub or Google                    | [Sign-in](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md)           |
| The app on a phone: links, the back gesture, the store, notifications, tabs      | [Phones](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md)             |
| A screen on a live connection, a slow reply, a stream of changes, stored results | [Contract clients](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md) |
| Work in a queue, a schedule, a retry                                             | [Jobs](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md)                 |
| A Discord bot                                                                    | [Discord](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/discord.md)           |
| A GitHub App and its webhooks                                                    | [GitHub Apps](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/github.md)        |
| Claude or another AI client that calls the app's tools                           | [Test it](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#test-it) in the MCP guide        |
| An email, an encrypted column, the keys a write published, a theme's colors      | The sections below                                                                                      |

A package that is no app takes its database from [`@shivaedev/test-sql`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme). Any other outside HTTP service comes from test-story's [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service).

## The app's database

`appTestDatabase(app)` from `@shivaedev/test-kits/host/appTestDatabase.ts` gives each story its own copy of a PostgreSQL database that the app's migrations have prepared. Spread the result into a story kit. The [test-sql guide](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#story-kits) shows it, and what to do when a story starts on an empty database.

## The running app

`startedHost` starts your app as [`webHost`](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app) composes it, on the story's database and a free port. It stops with the story:

```ts
import { startedHost } from "@shivaedev/test-kits/host/started.ts";

const host = yield* startedHost(webHost(app, web), { auth: AppAuth });
const stranger = yield* host.visitor();
const alice = yield* host.signedIn("alice", { role: "owner" });
```

`visitor()` is somebody new with a [browser of their own](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md). `signedIn` is somebody with an account who has signed in already, with the account in `user`. She is `alice@app.test`, and gives a `password` when the story asks for it later. It takes the [same options as `mintUser`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md#start-signed-in) and needs `auth`, your declaration of the sign-in. `host.jobs` lets the [jobs](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md) run that the web server does itself, `host.logs` holds what it logged, and `host.context` its services.

The database, the port and the secret of the sign-in are set. Add the settings of your app in `env`, and give `undefined` to take one away. This app runs behind a proxy at `https://app.example`, and does not start, because it does not know whom to trust:

```ts
yield* startedHost(webHost(app, web), { behindProxy: true, env: { TRUSTED_PROXY: undefined } });
```

`host.baseUrl` is where a request goes, and `host.origin` is the address that people see. Without a proxy they are the same.

## Email delivery

`inbox()` from `@shivaedev/test-kits/email/adapters/inbox.ts` receives what the real email worker sends. Provide its `mailerLayer` to that worker. `nextEmail` waits for the next message, `emails()` lists those that arrived, and `endpoint` makes the provider fail. `emailLink(email)` from `@shivaedev/test-kits/email/link.ts` reads the first link of a message and fails with `MissingEmailLink` when there is none.

## Encrypted columns

A story that writes or reads `encrypted(...)` columns needs `columnKeyTestLayer` from `@shivaedev/test-kits/sql/columnKeyTestLayer.ts`. Start the host with `COLUMN_ENCRYPTION_KEY` set to `COLUMN_ENCRYPTION_TEST_KEY` from the same module, so that the host opens what the story sealed, and the other way round.

## Published change keys

`body.pipe(expectPublished(keys))` from `@shivaedev/test-kits/sql/testing.ts` checks which keys were published. The [change guide](https://github.com/ShivaeDev/platform/blob/main/docs/framework/changes.md) explains it.

## Signed webhooks

`deliverWebhook` from `@shivaedev/test-kits/webhooks/deliver.ts` sends a signed delivery to the app's receiver and returns the answer. The [webhooks package](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme) shows it.

## Theme colors

`unreadableColors(css, accents)` from `@shivaedev/test-kits/theme/unreadableColors.ts` is an Effect that reads the theme tokens of an app's stylesheet and lists each text color below 4.5:1 and each focus ring below 3:1, such as `light: card-foreground on card: 4.48:1 (requires 4.5:1)`. It checks the pairs that today's shadcn buttons, badges and notices draw on each surface, a danger button's red text on its red tint among them; `accents` names the app's own text tokens, which are checked on every surface too. A story asserts that the list is empty:

```ts
expect(yield* unreadableColors(css, ["highlight"])).toStrictEqual([]);
```

Each token is declared as `--card: light-dark(#ffffff, #171717);`, as in the starter's `main.css`; a missing or differently written one fails with `MissingThemeColor`, which names it. The check reads tokens, not screens, so a color that a component writes itself stays unchecked.

## Commands for stand-in spawners

A kit that stands in for the `ChildProcessSpawner` the code under test takes changes the commands that code hands it before the real spawner starts them: it points `psql` at a container, puts a stub tool on `PATH`, or swaps a command for a Node child that stays open so the story can interrupt it. `@shivaedev/test-kits/process/commands.ts` makes those changes, so a stand-in spawner never imports `ChildProcess` itself:

- `rewriteCommand(command, { env })` adds variables to any command's environment, replacing those with the same name.
- `rewriteCommand(command, { command, args, env })` changes a single command's executable or arguments and keeps its other options.

```ts
const stubbed = ChildProcessSpawner.make((command) => spawner.spawn(rewriteCommand(command, { env: { PATH: stubs } })));
```

## Install

```sh
pnpm add --save-dev @shivaedev/test-kits effect
```

The runtime packages a kit works with are peers, such as Better Auth for sign-in. [Phones](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md) also need `@shivaedev/native`, `@effect/platform-node`, `@capacitor/core` and `@aparajita/capacitor-secure-storage`, and the plugin of each optional part the app has.
