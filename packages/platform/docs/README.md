# How Platform fits together

Platform gives an app written in Effect one way to do each job: store data, answer a request, show the answer on a screen, run work later, test all of it. You write what is special about your app. The wiring between the parts is there already, and it stays plain Effect: your services, errors and scopes work as Effect's own guide describes them.

Start with [your first app](./quickstart.md), then [add a feature](./add-a-feature.md) to it. When several people share something, read [share with a group](./share-with-a-group.md) as well. This page shows the parts and names the package that owns each job.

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
    Database -->|"a job is waiting"| Jobs["Your server<br/>jobs"]
```

1. The screen calls a command. Its client is typed, because `build` writes it from the command's own code.
2. The server finds out who is asking, and `identity` gives that person to the command. The command never takes a user id from the browser.
3. The command does its work through a repository, which writes to PostgreSQL. All writes of one command can share a transaction, and a job for later can be part of it.
4. Once the transaction is saved, the server learns which rows changed. It runs the open queries that show them again and sends the new answers to every screen, the laptop included.
5. The server picks up the job. When the app has grown, [a worker of its own](../../deploy/docs/worker.md) does.

You write the screen, the command, the repository's model and the job. A failure such as "this title is taken" has a type all the way from the command to the screen.

## The application path

An app depends on [`@shivaedev/platform`](../../platform/README.md), which brings every package in the first three tables. It imports each module from the package that owns it, such as `@shivaedev/sql/transact.ts`.

### Every app

| Package                                    | Its job                                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| [contract](../../contract/README.md)       | Queries and commands: what a screen can ask for and what it can do.                   |
| [sql](../../sql/README.md)                 | Models, repositories, transactions and migrations on PostgreSQL.                      |
| [service](../../service/README.md)         | Services of your own that name what they need.                                        |
| [errors](../../errors/README.md)           | The failures that server and screen share, and hiding secrets in logs.                |
| [identity](../../identity/README.md)       | Signing in, who is asking, and what that person may do.                               |
| [access](../../access/README.md)           | The roles of your app and what each one allows.                                       |
| [server](../../server/README.md)           | The host that serves your modules, your pages and the live updates.                   |
| [client](../../client/README.md)           | Pages, links and the signed-in session on the screen. [How to write one](./pages.md). |
| [kit](../../kit/README.md)                 | Buttons, fields, dialogs, menus and lists.                                            |
| [form](../../form/README.md)               | Forms that keep what a person typed and check it with your schema.                    |
| [changes](../../changes/README.md)         | The keys that say which rows changed, for code that writes outside a repository.      |
| [environment](../../environment/README.md) | Whether this process is a deployment, and the address people reach it at.             |

### When your app needs it

| Package                                  | Its job                                                            |
| ---------------------------------------- | ------------------------------------------------------------------ |
| [jobs](../../jobs/README.md)             | Work that runs later in the background and survives a restart.     |
| [email](../../email/README.md)           | Mail through Resend, sent by a job.                                |
| [push](../../push/README.md)             | Notifications on phones that only the receiving phone can read.    |
| [native](../../native/README.md)         | Your web app as an app for Android and iOS.                        |
| [account](../../account/README.md)       | The pages to sign in, sign up and change or delete an account.     |
| [table](../../table/README.md)           | Rows that people sort, search and tick.                            |
| [chart](../../chart/README.md)           | Lines, bars and areas.                                             |
| [chat](../../chat/README.md)             | Conversations, with an agent or between people.                    |
| [icon](../../icon/README.md)             | Every icon of Lucide.                                              |
| [admin](../../admin/README.md)           | Pages for the people who run the app, each behind a permission.    |
| [feedback](../../feedback/README.md)     | What people say about the app, with an inbox in the admin area.    |
| [photos](../../photos/README.md)         | Photos in what people write, shown only to those who may see them. |
| [files](../../files/README.md)           | Files under a name in a bucket, stored and read back.              |
| [rate-limit](../../rate-limit/README.md) | A limit on how often somebody may do something.                    |
| [webhooks](../../webhooks/README.md)     | Signed messages from other services, each one recorded once.       |

### Talking to something outside

| Package                              | Its job                                                                |
| ------------------------------------ | ---------------------------------------------------------------------- |
| [http](../../http/README.md)         | Any JSON API, with a time limit, a size limit and typed failures.      |
| [github](../../github/README.md)     | GitHub's API, with care for its rate limits.                           |
| [discord](../../discord/README.md)   | Discord's API and its live connection.                                 |
| [mcp](../../mcp/README.md)           | Tools that AI clients call as a signed-in person.                      |
| [calendar](../../calendar/README.md) | A person's Google Calendar: when they are busy, and your events in it. |
| [command](../../command/README.md)   | Other programs on the same machine, stopped when your code stops.      |

### Nobody has asked for it yet

These jobs have no package, because no app needed them so far. None of them is hard. Build the small version in your app, and tell us at [the issues](https://github.com/ShivaeDev/platform/issues) that you need it, so that the next app finds it ready.

| Job                                | Until then                                                                                                                                                        |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Take payments                      | Send people to Stripe's own page with `http`. `webhooks` checks the signature of Stripe's answer, and its handler puts a job into the queue.                      |
| Search in long texts               | PostgreSQL does it: a `tsvector` column with an index in a migration, and [SQL of your own](../../sql/README.md#write-the-sql-yourself) that names what it reads. |
| Attach any file to a row           | `files` stores it, and a route of your own takes it and gives it back to those who may see it. For pictures there is `photos`.                                    |
| Sign in with a link from a mail    | A password, Google or another provider.                                                                                                                           |
| The ready pages in other languages | Your own texts are yours. The pages of `account` and `admin` speak English.                                                                                       |
| Change something without a network | What somebody typed into a form survives. Everything else needs the network.                                                                                      |

### Building, testing and running it

An app takes these for itself, most of them as development dependencies. The starter has them set up.

| Package                                          | Its job                                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------------------- |
| [create-app](../../create-app/README.md)         | Makes a new app from the starter, and brings later changes of the starter to it. |
| [build](../../build/README.md)                   | Writes the typed client of your modules and sets up Vite, Vitest and `pnpm dev`. |
| [test-story](../../test-story/README.md)         | Tests that read like a short story and run the real thing.                       |
| [test-kits](../../test-kits/README.md)           | A signed-in person, an inbox, a phone or a Discord server for those stories.     |
| [test-sql](../../test-sql/README.md)             | A clean PostgreSQL database for every test.                                      |
| [quality](../../quality/README.md)               | The checks every change passes, with the rules already chosen.                   |
| [local-postgres](../../local-postgres/README.md) | One PostgreSQL on your machine for all your apps. Platform brings it.            |
| [browser-check](../../browser-check/README.md)   | Pictures of the running app, on a phone and a computer, and old against new.     |
| [vitest-rerun](../../vitest-rerun/README.md)     | Runs a failed test again and tells you which ones are flaky.                     |
| [heavy-lock](../../heavy-lock/README.md)         | Lets only one heavy command run at a time on your machine.                       |
| [skills](../../skills/README.md)                 | Instructions for coding agents, copied into your repository.                     |
| [deploy](../../deploy/README.md)                 | The web server, the database and, later, a worker on Railway.                    |

### For authors of packages

[script](../../script/README.md) runs a script or a command line tool, and [releases](../../releases/README.md) turns change notes into versions.

### An app on React

The screens above are drawn with [Effect UI](https://effect.website). An app that was made with React keeps its screens and uses [react](../../react/README.md) for its queries, routes and session, [site](../../site/README.md) for its landing page, and `form` and `admin` in their React versions.

## What works alone

These parts for the screen work in any app on Effect UI, without the server, the sign-in or the contract of Platform: [form](../../form/docs/any-app.md), [table](../../table/README.md), [chart](../../chart/README.md), [chat](../../chat/README.md), [kit](../../kit/README.md) and [icon](../../icon/README.md). On a server of your own, so do [http](../../http/README.md), [errors](../../errors/README.md) and [command](../../command/README.md).

The others work together, because each relies on the next: `contract` brings a command to the screen, `server` answers it, `identity` says who asks, `sql` tells which rows changed, and `client` shows it. A form whose command comes from a contract needs them as well.

## What stays yours

[What is safe, and what stays yours](./security.md) says what the app is protected against and what you have to look at yourself. Platform does not decide who may see what, what your texts say, how your screens look or what happens to edits made without a network. It also has no second cache beside the queries, loads no related rows by itself, and does not ask you to build on events.

## More about one topic

- Data: [migrations](../../sql/docs/migrations.md), [columns](../../sql/docs/columns.md), [SQL of your own](../../sql/README.md#write-the-sql-yourself).
- Requests: [who is calling](../../identity/README.md#ask-who-is-calling), [other origins](../../identity/docs/other-origins.md).
- Screens: [pages](./pages.md), [forms](../../form/README.md), [live updates](../../contract/docs/live-updates.md), [how they work](../../contract/docs/how-live-updates-work.md).
