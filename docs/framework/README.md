# How Platform fits together

Platform gives an app written in Effect one way to do each job: store data, answer a request, show the answer on a screen, run work later, test all of it. You write what is special about your app. The wiring between the parts is there already, and it stays plain Effect: your services, errors and scopes work as Effect's own guide describes them.

Start with [your first app](./quickstart.md), then [add a feature](./add-a-feature.md) to it. This page shows the parts and names the package that owns each job.

## The way of a request

Ada opens her notes on her phone and on her laptop, and adds one on the phone.

```mermaid
flowchart LR
    Screen["Ada's phone<br/>client, form"] -->|"create a note"| Host["Your server<br/>server, identity"]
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

| Package                                             | Its job                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [contract](../../packages/contract/README.md)       | Queries and commands: what a screen can ask for and what it can do.                   |
| [sql](../../packages/sql/README.md)                 | Models, repositories, transactions and migrations on PostgreSQL.                      |
| [service](../../packages/service/README.md)         | Services of your own that name what they need.                                        |
| [errors](../../packages/errors/README.md)           | The failures that server and screen share, and hiding secrets in logs.                |
| [identity](../../packages/identity/README.md)       | Signing in, who is asking, and what that person may do.                               |
| [access](../../packages/access/README.md)           | The roles of your app and what each one allows.                                       |
| [server](../../packages/server/README.md)           | The host that serves your modules, your pages and the live updates.                   |
| [client](../../packages/client/README.md)           | Pages, links and the signed-in session on the screen. [How to write one](./pages.md). |
| [kit](../../packages/kit/README.md)                 | Buttons, fields, dialogs, menus and lists.                                            |
| [form](../../packages/form/README.md)               | Forms that keep what a person typed and check it with your schema.                    |
| [changes](../../packages/changes/README.md)         | The keys that say which rows changed, for code that writes outside a repository.      |
| [environment](../../packages/environment/README.md) | Whether this process is a deployment, and the address people reach it at.             |

### When your app needs it

| Package                                           | Its job                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------ |
| [jobs](../../packages/jobs/README.md)             | Work that runs later in the worker and survives a restart.         |
| [email](../../packages/email/README.md)           | Mail through Resend, sent by a job.                                |
| [push](../../packages/push/README.md)             | Notifications on phones that only the receiving phone can read.    |
| [native](../../packages/native/README.md)         | Your web app as an app for Android and iOS.                        |
| [site](../../packages/site/README.md)             | The landing page.                                                  |
| [account](../../packages/account/README.md)       | The pages to sign in, sign up and change or delete an account.     |
| [table](../../packages/table/README.md)           | Rows that people sort, search and tick.                            |
| [chart](../../packages/chart/README.md)           | Lines, bars and areas.                                             |
| [icon](../../packages/icon/README.md)             | Every icon of Lucide.                                              |
| [admin](../../packages/admin/README.md)           | Pages for the people who run the app, each behind a permission.    |
| [feedback](../../packages/feedback/README.md)     | What people say about the app, with an inbox in the admin area.    |
| [photos](../../packages/photos/README.md)         | Photos in what people write, shown only to those who may see them. |
| [files](../../packages/files/README.md)           | Files under a name in a bucket, stored and read back.              |
| [rate-limit](../../packages/rate-limit/README.md) | A limit on how often somebody may do something.                    |
| [webhooks](../../packages/webhooks/README.md)     | Signed messages from other services, each one recorded once.       |

### Talking to something outside

| Package                                       | Its job                                                                |
| --------------------------------------------- | ---------------------------------------------------------------------- |
| [http](../../packages/http/README.md)         | Any JSON API, with a time limit, a size limit and typed failures.      |
| [github](../../packages/github/README.md)     | GitHub's API, with care for its rate limits.                           |
| [discord](../../packages/discord/README.md)   | Discord's API and its live connection.                                 |
| [mcp](../../packages/mcp/README.md)           | Tools that AI clients call as a signed-in person.                      |
| [calendar](../../packages/calendar/README.md) | A person's Google Calendar: when they are busy, and your events in it. |
| [command](../../packages/command/README.md)   | Other programs on the same machine, stopped when your code stops.      |

### Building, testing and running it

An app takes these for itself, most of them as development dependencies. The starter has them set up.

| Package                                                   | Its job                                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [create-app](../../packages/create-app/README.md)         | Makes a new app from the starter, and brings later changes of the starter to it. |
| [build](../../packages/build/README.md)                   | Writes the typed client of your modules and sets up Vite, Vitest and `pnpm dev`. |
| [test-story](../../packages/test-story/README.md)         | Tests that read like a short story and run the real thing.                       |
| [test-kits](../../packages/test-kits/README.md)           | A signed-in person, an inbox, a phone or a Discord server for those stories.     |
| [test-sql](../../packages/test-sql/README.md)             | A clean PostgreSQL database for every test.                                      |
| [quality](../../packages/quality/README.md)               | The checks every change passes, with the rules already chosen.                   |
| [local-postgres](../../packages/local-postgres/README.md) | One PostgreSQL on your machine for all your apps. Platform brings it.            |
| [browser-check](../../packages/browser-check/README.md)   | Pictures of the running app, on a phone and a computer, and old against new.     |
| [vitest-rerun](../../packages/vitest-rerun/README.md)     | Runs a failed test again and tells you which ones are flaky.                     |
| [heavy-lock](../../packages/heavy-lock/README.md)         | Lets only one heavy command run at a time on your machine.                       |
| [skills](../../packages/skills/README.md)                 | Instructions for coding agents, copied into your repository.                     |
| [deploy](../../packages/deploy/README.md)                 | The web server, the worker and the database on Railway.                          |

### For authors of packages

[script](../../packages/script/README.md) runs a script or a command line tool, and [releases](../../packages/releases/README.md) turns change notes into versions.

### An app on React

The screens above are drawn with [Effect UI](https://effect.website). An app that was made with React keeps its screens and uses [react](../../packages/react/README.md) for its queries, routes and session, with `form` and `admin` in their React versions.

## What stays yours

Platform does not decide who may see what, what your texts say, how your screens look or what happens to edits made without a network. It also has no second cache beside the queries, loads no related rows by itself, and does not ask you to build on events.

## More about one topic

- Data: [migrations](../../packages/sql/docs/migrations.md), [columns](../../packages/sql/docs/columns.md), [SQL of your own](../../packages/sql/README.md#write-the-sql-yourself).
- Requests: [who is calling](../../packages/identity/README.md#ask-who-is-calling), [other origins](../../packages/identity/docs/other-origins.md), [without Better Auth or without the app host](../../packages/identity/docs/own-host.md).
- Screens: [pages](./pages.md), [forms](../../packages/form/docs/effect-ui.md), [live updates](../../packages/contract/docs/live-updates.md), [how they work](../../packages/contract/docs/how-live-updates-work.md), [the life of a session](../../packages/react/docs/how-a-session-lives.md).
