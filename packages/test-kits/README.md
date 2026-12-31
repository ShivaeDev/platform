# @shivaedev/test-kits

What stories need around the app before they can begin: an inbox, a signed-in person, a phone, a Discord server. One call gives a story about notes a person whose session the real host accepts, without a sign-in form:

```ts
const alice = yield* host.signedIn("alice", { role: "owner" });
const response = yield* alice.request("/notes");
```

Only what stands outside the application is fake. Its auth, its SQL, its RPC and its HTTP run for real.

## Which kit you need

Put a kit into the application's own story kit in `test-support/`, behind its traits and verbs; the [test-story guide](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md) explains how. Each one is an Effect to acquire in `create` or in a trait, unless its page says otherwise, and it closes with the story.

| Your story has                                                                   | Read                                                                                                                         |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| The app on a database of its own                                                 | [The app's database](#the-apps-database)                                                                                     |
| The app itself, on your machine or behind a proxy                                | [The running app](#the-running-app)                                                                                          |
| The whole app open in a browser                                                  | [Open the whole app](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#open-the-whole-app) |
| Somebody who is signed in, a sign-in through GitHub or Google                    | [Sign-in](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md)                                |
| The app on a phone: links, the back gesture, the store, notifications, tabs      | [Phones](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md)                                  |
| A screen on a live connection, a slow reply, a stream of changes, stored results | [Contract clients](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md)                      |
| Somebody who chooses a photo, or has sent one                                    | [Photos](#photos)                                                                                                            |
| Files that the app keeps in a bucket                                             | [Test it](https://github.com/ShivaeDev/platform/tree/main/packages/files#test-it) in the files guide                         |
| Work in a queue, a schedule, a retry                                             | [Jobs](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md)                                      |
| A Discord bot                                                                    | [Discord](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/discord.md)                                |
| A GitHub App and its webhooks                                                    | [GitHub Apps](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/github.md)                             |
| Claude or another AI client that calls the app's tools                           | [Test it](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#test-it) in the MCP guide                             |
| The colors of a theme, or a program whose commands it replaces                   | [Colors and commands](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/colors-and-commands.md)        |
| An email, an encrypted column, the keys a write published                        | The sections below                                                                                                           |

A package that is no app takes its database from [`@shivaedev/test-sql`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme). Any other outside HTTP service comes from test-story's [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service).

## The app's database

`appTestDatabase(app)` from `@shivaedev/test-kits/host/appTestDatabase.ts` gives each story its own copy of a PostgreSQL database that the app's migrations have prepared. Spread the result into a story kit. The [test-sql guide](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#story-kits) shows it, and what to do when a story starts on an empty database.

It also stops at a table whose rows are deleted along with another row, such as a person's notes, when no index starts with that column. The message has the `create index` line for a new migration. Without the index a list of one person's notes reads the notes of everybody.

## The running app

`startedHost` starts your app from its description, as [`webHost`](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app) composes it, on the story's database and a free port. It stops with the story:

```ts
import { startedHost } from "@shivaedev/test-kits/host/started.ts";

const host = yield* startedHost(app, web);
const stranger = yield* host.visitor();
const alice = yield* host.signedIn("alice", { role: "owner" });
```

`visitor()` is somebody new with a [browser of their own](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md). `signedIn` is somebody with an account who has signed in already, with the account in `user`. Ask for the same name again and you get the same person, so a verb can take a name and needs no list of who is there. She is `alice@app.test`, and gives a `password` when the story asks for it later. It takes the [same options as `mintUser`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md#start-signed-in), and works for an app whose description has `auth`. `host.jobs` lets the [jobs](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md) run that the web server does itself, `host.logs` holds what it logged, and `host.context` its services.

`host.timePasses("31 days")` lets that time pass: the jobs that came due have run when it returns, and it fails with `JobsCrashed` when one of them crashed. Everybody stays signed in, because it moves the sessions in the story's database too. `TestClock.adjust` moves neither, so jobs stay where they are and sessions run out. Somebody who signed in through the real form is signed out all the same once the cookie from the host ends.

The app and its jobs live in the story's time, which starts on 14 October 2026 at noon UTC. Only a host in a kit's [`layer`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md) runs in real time, because it starts before any story does.

The database, the port and the secret of the sign-in are set. Add the settings of your app in `env`, and give `undefined` to take one away. This app runs behind a proxy at `https://app.example`, and does not start, because it does not know whom to trust:

```ts
yield* startedHost(app, web, { behindProxy: true, env: { TRUSTED_PROXY: undefined } });
```

`host.baseUrl` is where a request goes, and `host.origin` is the address that people see. Without a proxy they are the same.

`replacements` stands in for what the app must not reach, such as another service. They go before those that the description has already. An app that runs its jobs in a worker starts it the same way, and it has the `jobs`, `logs`, `context` and `timePasses` of a host:

```ts
import { startedWorker } from "@shivaedev/test-kits/host/startedWorker.ts";

const worker = yield* startedWorker(app, { replacements: mail.mailerLayer });
yield* worker.jobs.runUntilIdle();
```

## Email delivery

`inbox()` from `@shivaedev/test-kits/email/adapters/inbox.ts` receives what your app sends. Put its `mailerLayer` into the `replacements` of the process that runs the jobs. `nextEmail` waits for the next message, `emails()` lists those that arrived, and `endpoint` makes the provider fail. `emailLink(email)` from `@shivaedev/test-kits/email/link.ts` reads the first link of a message and fails with `MissingEmailLink` when there is none.

## Photos

For an app with [`@shivaedev/photos`](https://github.com/ShivaeDev/platform/tree/main/packages/photos#readme):

```ts
const picker = yield* photoPicker; // in create
yield* picker.chooses([samplePhoto], "Add photos"); // on the page, by the field's label
const photoId = yield* sentPhoto(alice); // sent already, to put into a command
```

They come from `picker.ts`, `sample.ts` and `sent.ts` in `@shivaedev/test-kits/photos/`. The host gets the bytes that were chosen, so a story can tell two photos apart, and an empty `Uint8Array` is a file that the browser cannot read. A photo that the host refuses fails with `PhotoNotStored` and its `status`.

## Encrypted columns

A story that writes or reads `encrypted(...)` columns needs `columnKeyTestLayer` from `@shivaedev/test-kits/sql/columnKeyTestLayer.ts`. Start the host with `COLUMN_ENCRYPTION_KEY` set to `COLUMN_ENCRYPTION_TEST_KEY` from the same module, so that the host opens what the story sealed, and the other way round.

## Published change keys

`body.pipe(expectPublished(keys))` from `@shivaedev/test-kits/sql/testing.ts` checks which [keys](https://github.com/ShivaeDev/platform/blob/main/packages/changes/README.md) the body announced, in any order. Put it around the code that commits. What was rolled back does not count, and a wrong set fails with `PublishedKeysMismatch`, which names both.

## Signed webhooks

`deliverWebhook` from `@shivaedev/test-kits/webhooks/deliver.ts` sends a signed delivery to the app's receiver and returns the answer. The [webhooks package](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme) shows it.

## Install

```sh
pnpm add --save-dev @shivaedev/test-kits effect
```

The runtime packages a kit works with are peers, such as Better Auth for sign-in. [Phones](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md) also need `@shivaedev/native`, `@effect/platform-node`, `@capacitor/core` and `@aparajita/capacitor-secure-storage`, and the plugin of each optional part the app has.
