# How Platform fits together

Platform gives an app written in Effect one way to do each job: store data, answer a request, show the answer on a screen, run work later, test all of it. You write what is special about your app. The wiring between the parts is there already, and it stays plain Effect: your services, errors and scopes work as Effect's own guide describes them.

Start with [your first app](./quickstart.md), then [add a feature](./add-a-feature.md) to it. This page shows the parts and names the package that owns each job.

## The way of a request

Ada opens her notes on her phone and on her laptop, and adds one on the phone.

```mermaid
flowchart LR
    Screen["Ada's phone<br/>react, form"] -->|"create a note"| Host["Your server<br/>server, identity"]
    Host --> Operation["Your command<br/>contract"]
    Operation --> Repository["Your repository<br/>sql"]
    Repository --> Database[("PostgreSQL")]
    Database -->|"notes changed"| Live["Your server<br/>runs the open queries again"]
    Live -->|"the new list"| Other["Ada's laptop"]
    Database -->|"a job is waiting"| Worker["Your worker<br/>jobs"]
```

1. The screen calls a command. Its client is typed, because `build` writes it from the command's own code.
2. The server finds out who is asking, and `identity` gives that person to the command. The command never takes a user id from the browser.
3. The command does its work through a repository, which writes to PostgreSQL. All writes of one command can share a transaction, and a job for later can be part of it.
4. Once the transaction is saved, the server learns which rows changed. It runs the open queries that show them again and sends the new answers to every screen, the laptop included.
5. The worker, a second process, picks up the job.

You write the screen, the command, the repository's model and the job. A failure such as "this title is taken" has a type all the way from the command to the screen.

## The application path

An app depends on [`@shivaedev/platform`](../../packages/platform/README.md), which brings every package in the first three tables. It imports each module from the package that owns it, such as `@shivaedev/sql/transact.ts`.

### Every app

| Package                                             | Its job                                                                          |
| --------------------------------------------------- | -------------------------------------------------------------------------------- |
| [contract](../../packages/contract/README.md)       | Queries and commands: what a screen can ask for and what it can do.              |
| [sql](../../packages/sql/README.md)                 | Models, repositories, transactions and migrations on PostgreSQL.                 |
| [service](../../packages/service/README.md)         | Services of your own that name what they need.                                   |
| [errors](../../packages/errors/README.md)           | The failures that server and screen share, and hiding secrets in logs.           |
| [identity](../../packages/identity/README.md)       | Signing in, who is asking, and what that person may do.                          |
| [access](../../packages/access/README.md)           | The roles of your app and what each one allows.                                  |
| [server](../../packages/server/README.md)           | The host that serves your modules, your pages and the live updates.              |
| [react](../../packages/react/README.md)             | Queries, commands, routes and the signed-in session on the screen.               |
| [form](../../packages/form/README.md)               | Forms that keep what a person typed and check it with your schema.               |
| [changes](../../packages/changes/README.md)         | The keys that say which rows changed, for code that writes outside a repository. |
| [environment](../../packages/environment/README.md) | Whether this process is a deployment, and the address people reach it at.        |

### When your app needs it

| Package                                           | Its job                                                                       |
| ------------------------------------------------- | ----------------------------------------------------------------------------- |
| [jobs](../../packages/jobs/README.md)             | Work that runs later in the worker and survives a restart.                    |
| [email](../../packages/email/README.md)           | Mail through Resend, sent by a job.                                           |
| [push](../../packages/push/README.md)             | Notifications on phones that only the receiving phone can read.               |
| [native](../../packages/native/README.md)         | Your web app as an app for Android and iOS.                                   |
| [admin](../../packages/admin/README.md)           | Pages for the people who run the app, each behind a permission.               |
| [rate-limit](../../packages/rate-limit/README.md) | A limit on how often somebody may do something.                               |
| [webhooks](../../packages/webhooks/README.md)     | Signed messages from other services, each one recorded once.                  |
| [reconciler](../../packages/reconciler/README.md) | Work in the background that wakes when your data changes or a deadline comes. |
| [events](../../packages/events/README.md)         | The history of a thing, kept beside its current row.                          |

### Talking to something outside

| Package                                     | Its job                                                           |
| ------------------------------------------- | ----------------------------------------------------------------- |
| [http](../../packages/http/README.md)       | Any JSON API, with a time limit, a size limit and typed failures. |
| [github](../../packages/github/README.md)   | GitHub's API, with care for its rate limits.                      |
| [discord](../../packages/discord/README.md) | Discord's API and its live connection.                            |
| [mcp](../../packages/mcp/README.md)         | Tools that AI clients call as a signed-in person.                 |
| [command](../../packages/command/README.md) | Other programs on the same machine, stopped when your code stops. |

### Building, testing and running it

An app takes these for itself, most of them as development dependencies. The starter has them set up.

| Package                                                   | Its job                                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [create-app](../../packages/create-app/README.md)         | Makes a new app from the starter, and brings later changes of the starter to it. |
| [build](../../packages/build/README.md)                   | Writes the typed client of your modules and sets up Vite and Vitest.             |
| [test-story](../../packages/test-story/README.md)         | Tests that read like a short story and run the real thing.                       |
| [test-kits](../../packages/test-kits/README.md)           | A signed-in person, an inbox, a phone or a Discord server for those stories.     |
| [test](../../packages/test/README.md)                     | The runner below the stories, for a plain Effect test.                           |
| [test-sql](../../packages/test-sql/README.md)             | A clean PostgreSQL database for every test.                                      |
| [quality](../../packages/quality/README.md)               | The checks every change passes, with the rules already chosen.                   |
| [local-postgres](../../packages/local-postgres/README.md) | One PostgreSQL on your machine for all your apps. Platform brings it.            |
| [browser-check](../../packages/browser-check/README.md)   | A screenshot of the running app, for you or your agent.                          |
| [vitest-rerun](../../packages/vitest-rerun/README.md)     | Runs a failed test again and tells you which ones are flaky.                     |
| [heavy-lock](../../packages/heavy-lock/README.md)         | Lets only one heavy command run at a time on your machine.                       |
| [skills](../../packages/skills/README.md)                 | Instructions for coding agents, copied into your repository.                     |
| [deploy](../../packages/deploy/README.md)                 | The web server, the worker and the database on Railway.                          |

### For authors of packages

[script](../../packages/script/README.md) runs a script or a command line tool, [releases](../../packages/releases/README.md) turns change notes into versions, and [types](../../packages/types/README.md) holds helpers for TypeScript's types.

## What stays yours

Platform does not decide who may see what, what your texts say, how your screens look or what happens to edits made without a network. It also has no second cache beside the queries, loads no related rows by itself, and does not ask you to build on events.

## Secure invite codes and tokens

Take anything a stranger must not guess from Effect's `SecureRandom`. The host provides it.

```ts
import { Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Hex from "effect/encoding/Hex";

const inviteCode = Effect.gen(function* () {
	const random = yield* SecureRandom.SecureRandom;
	return Hex.encode(yield* random.randomBytes(8));
});
```

In a story `SecureRandom` starts from the same seed every time, so the story can expect the exact code. `Digest` and `Mac` from the same module make hashes and signatures; `Mac.verify` compares in constant time.

## More about one topic

- Data: [migrations](./migrations.md), [migrations on PostgreSQL](./postgres-migrations.md), [column types](./postgres-codecs.md), [reading several tables](./cross-table-reads.md), [constraint failures](./constraint-errors.md), [settings with defaults](./entity-settings.md).
- Requests: [a request and its caller](./request-context.md), [Better Auth](./auth-boundary.md), [native RPC](./native-rpc.md), [cancellation](./cancellation.md).
- Screens: [live updates](./live-updates.md), [changes at commit](./changes.md), [editing](./editing.md), [the life of the client](./client-lifecycle.md).
