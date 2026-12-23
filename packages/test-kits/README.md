# @shivaedev/test-kits

Stories need an inbox, a signed-in person, a phone or a Discord server before they can begin. This package brings those outside parts as fakes that behave like the real thing, so the application under test keeps its real code.

## Why you want this

A story about notes should not begin with a sign-in form. One call in the kit gives it a person whose session the real host accepts:

```ts
const alice = yield* mintUser(AppAuth, { origin: host.baseUrl }, "alice", { role: "owner" });
const response = yield* client.get("/notes", { headers: alice.headers });
```

Only what stands outside the application is fake. Its auth, its SQL, its RPC and its HTTP run for real.

## Which kit you need

Put a kit into the application's own story kit in `test-support/`, behind its traits and verbs; the [test-story guide](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md) explains how. Each one is an Effect to acquire in `create` or in a trait, unless its page says otherwise, and it closes with the story.

| Your story has                                                                   | Read                                                                                                                  |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| The app on a database of its own                                                 | [The app's database](#the-apps-database)                                                                              |
| Somebody who is signed in, a sign-in through GitHub or Google                    | [Sign-in](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md)                         |
| The app on a phone: links, the back gesture, the store, notifications, tabs      | [Phones](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md)                           |
| A screen on a live connection, a slow reply, a stream of changes, stored results | [Contract clients](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md)               |
| Work in a queue, a schedule, a retry                                             | [Jobs](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md)                               |
| A Discord bot                                                                    | [Discord](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/discord.md)                         |
| A GitHub App and its webhooks                                                    | [GitHub Apps](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/github.md)                      |
| Claude or another AI client that calls the app's tools                           | [Test it](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#test-it) in the MCP guide                      |
| The colors of a theme, or a program whose commands it replaces                   | [Colors and commands](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/colors-and-commands.md) |
| An email, an encrypted column, the keys a write published                        | The sections below                                                                                                    |

A package that is no app takes its database from [`@shivaedev/test-sql`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme). Any other outside HTTP service comes from test-story's [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service).

## The app's database

`appTestDatabase(app)` from `@shivaedev/test-kits/host/appTestDatabase.ts` gives each story its own copy of a PostgreSQL database that the app's migrations have prepared. Spread the result into a story kit. The [test-sql guide](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#story-kits) shows it, and what to do when a story starts on an empty database.

## Email delivery

`inbox()` from `@shivaedev/test-kits/email/adapters/inbox.ts` receives what the real email worker sends. Provide its `mailerLayer` to that worker. `nextEmail` waits for the next message, `emails()` lists those that arrived, and `endpoint` makes the provider fail. `emailLink(email)` from `@shivaedev/test-kits/email/link.ts` reads the first link of a message and fails with `MissingEmailLink` when there is none.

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
