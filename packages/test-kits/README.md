# @shivaedev/test-kits

What stories need around the app before they can begin: an inbox, a signed-in person, a phone, a Discord server. One call gives a story about notes a person whose session the real host accepts, without a sign-in form:

```ts
const alice = yield* host.signedIn("alice", { role: "owner" });
const response = yield* alice.request("/notes");
```

Only what stands outside the application is fake. Its auth, its SQL, its RPC and its HTTP run for real.

## Which kit you need

Acquire each one in `create` or in a trait of your app's own [story kit](https://github.com/ShivaeDev/platform/tree/main/packages/test-story#readme), and it closes with the story.

| Your story has                                                                      | Read                                                                                                                         |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| The app on a database of its own                                                    | [The app's database](#the-apps-database)                                                                                     |
| The app itself, its worker, time that passes, a proxy in front                      | [The running app](#the-running-app)                                                                                          |
| The whole app open in a browser                                                     | [Open the whole app](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#open-the-whole-app) |
| Accounts linked to GitHub or Google, a sign-in through them, a host of another kind | [Sign-in](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md)                                |
| The app on a phone: links, the back gesture, the store, notifications, tabs         | [Phones](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md)                                  |
| A screen without a host, or stored results                                          | [Contract clients](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md)                      |
| Somebody who chooses a photo, or has sent one                                       | [Photos](#photos)                                                                                                            |
| Files that the app keeps in a bucket                                                | [Test it](https://github.com/ShivaeDev/platform/tree/main/packages/files#test-it) in the files guide                         |
| A job that crashes, a schedule, a queue of a package that is no app                 | [Jobs](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md)                                      |
| A Discord bot                                                                       | [Discord](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/discord.md)                                |
| A GitHub App and its webhooks                                                       | [GitHub Apps](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/github.md)                             |
| A signed webhook of another service                                                 | [Test it](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#test-it) in the webhooks guide                   |
| Claude or another AI client that calls the app's tools                              | [Test it](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#test-it) in the MCP guide                             |
| The colors of a theme, or a program whose commands it replaces                      | [Colors and commands](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/colors-and-commands.md)        |
| An email, an encrypted column, the keys a write published                           | The sections below                                                                                                           |

Any other outside HTTP service comes from test-story's [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service).

## The app's database

`appTestDatabase(app)` from `@shivaedev/test-kits/host/appTestDatabase.ts` gives each story its own copy of a PostgreSQL database that the app's migrations have prepared. The tests stop there when the migrations lack a column that the sign-in needs, or an index that a delete needs. Spread the result into a story kit, as the [test-sql guide](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#story-kits) shows.

## The running app

`startedHost` starts your app from its [description](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app) on the story's database and a free port:

```ts
import { startedHost } from "@shivaedev/test-kits/host/started.ts";

const host = yield* startedHost(app, web);
const stranger = yield* host.visitor();
const alice = yield* host.signedIn("alice", { role: "owner" });
```

It also stops when a table would hold up [the deletion of an account](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md#know-that-no-column-is-forgotten), and names the column. And it stops when a table has both `owner` and `sharedWith`, such as the members of a flat, and no registration has a [`beforeAccountDeletion`](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md#hand-over-what-others-still-need) that says what becomes of the group. It can't see a group that an existing function forgets.

`visitor()` is somebody new with a [browser of their own](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#visit-the-app). `signedIn` is somebody with an account who has signed in already. Ask for the same name again and you get the same person, so a verb can take a name. She is `alice@app.test`, and gives a `password` when the story asks for it later.

`host.timePasses("31 days")` lets that time pass: the jobs and schedules that came due have run when it returns, also those of a worker, and everybody stays signed in. **`TestClock.adjust` alone moves neither,** so jobs stay where they are and sessions run out.

The app and its jobs live in the story's time, which starts on 14 October 2026 at noon UTC. Only a host in a kit's [`layer`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md#one-host-for-the-whole-file) runs in real time, because it starts before any story does.

The database, the port and the secret of the sign-in are set. Add the settings of your app in `env`, and give `undefined` to take one away. This app runs behind a proxy at `https://app.example`, and does not start, because it does not know whom to trust:

```ts
yield* startedHost(app, web, { behindProxy: true, env: { TRUSTED_PROXY: undefined } });
```

`replacements` stands in for what the app must not reach, such as another service or the mail provider. `host.jobs` runs the jobs:

```ts
const host = yield* startedHost(app, web, { replacements: mail.mailerLayer });
yield* host.jobs.runUntilIdle();
```

`runUntilIdle` runs what is due, retries included, and [fails when a job crashed](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md). The host also has `logs`, and `context` with its services. The worker of an app that [has one](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/worker.md) starts with `startedWorker(app)` from `@shivaedev/test-kits/host/startedWorker.ts` and has the same.

## Email delivery

`inbox()` from `@shivaedev/test-kits/email/adapters/inbox.ts` receives what your app sends. **Put its `mailerLayer` into the `replacements` of the host,** as above. Without it the app only logs its mails, and the inbox stays empty. `nextEmail` waits for the next message, `emails()` lists those that arrived, and `endpoint` makes the provider fail. `emailLink(email)` from `@shivaedev/test-kits/email/link.ts` reads the first link of a message, and `emailCode(email)` from `@shivaedev/test-kits/email/code.ts` the six digits of [a code to sign in](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/sign-in-with-a-code.md).

## Photos

For an app with [`@shivaedev/photos`](https://github.com/ShivaeDev/platform/tree/main/packages/photos#readme):

```ts
const picker = yield* photoPicker; // in create
yield* picker.gives([samplePhoto]); // the next picker that opens has this photo in it
yield* screen.click({ name: "Add photos", role: "button" }); // on the page
const photoId = yield* sentPhoto(alice); // sent already, to put into a command
```

`photoPicker` needs a page, so a kit that uses it has its stories in `*.dom.spec.ts` files. They come from `picker.ts`, `sample.ts` and `sent.ts` in `@shivaedev/test-kits/photos/`. The host gets the bytes that were chosen, so a story can tell two photos apart, and an empty `Uint8Array` is a file that the browser cannot read.

## Encrypted columns

A story that itself writes or reads `encrypted(...)` columns needs `columnKeyTestLayer` from `@shivaedev/test-kits/sql/columnKeyTestLayer.ts`. Start the host with `COLUMN_ENCRYPTION_KEY` set to `COLUMN_ENCRYPTION_TEST_KEY` from the same module, so that each opens what the other sealed.

## Published change keys

`body.pipe(expectPublished(keys))` from `@shivaedev/test-kits/sql/testing.ts` checks which [keys](https://github.com/ShivaeDev/platform/blob/main/packages/changes/README.md) the body announced, in any order. Put it around the code that commits, because what was rolled back does not count.
