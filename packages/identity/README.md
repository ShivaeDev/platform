# @shivaedev/identity

Lets people sign in to your app, and tells every operation who is calling and what they may do. Accounts, passwords and sessions come from [Better Auth](https://better-auth.com) and live in your own PostgreSQL.

You declare the sign-in once:

```ts
// src/server/AppAuth.ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

export const AppAuth = defineAuth({ options: { emailAndPassword: { enabled: true } } });
```

A module with `middleware: AuthenticatedUser` is for signed-in people only, and its operations read who is calling:

```ts
// src/modules/greeting/Greeting.ts
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { greetingWire } from "#generated/modules/greeting/Greeting.ts";

const Hello = query("hello", {
	*run() {
		const { name } = yield* SessionUser;
		return `Hello ${name}`;
	},
});

export const Greeting = defineModule({ middleware: AuthenticatedUser, name: "greeting", operations: [Hello], wire: greetingWire });
```

## Add sign-in to your app

An app from create-app has all of this already.

1. **Mount it.** `betterAuthMount(AppAuth)` goes into [`web.ts`](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app), and `auth: AppAuth` into the app's description.

2. **Set two variables.** `BETTER_AUTH_SECRET` signs the sessions: make one with `openssl rand -base64 32`. `PUBLIC_URL` is the address people open, such as `https://notes.example.com`. With `pnpm dev` you can leave `PUBLIC_URL` out.

3. **Create the tables.** This compares your database with `AppAuth` and prints a migration for what is missing:

   ```sh
   node src/server/main.ts auth-migration > src/server/migrations/0001_auth.ts
   pnpm migrate
   ```

4. **Sign in from the browser.** `makeAuth()` from [`client`](https://github.com/ShivaeDev/platform/tree/main/packages/client#readme) has the session and everything that people do with their account, and [`account`](https://github.com/ShivaeDev/platform/tree/main/packages/account#readme) has the pages. In React, read [the session guide](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md).

For **sign-in with Google**, write `providers: ["google"]` in `defineAuth` and [get the two keys](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/google.md). GitHub or another provider goes into `options.socialProviders`, and its keys come in [where you mount the sign-in](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs). The ready pages show a button for each.

`authCall` from `@shivaedev/identity/client/adapters/authCall.ts` makes an Effect of any other call of Better Auth's client. A sign-in that you call this way, such as one with a username, passes its input through `continuedSignIn` from `@shivaedev/identity/client/adapters/continuedSignIn.ts`. Otherwise somebody who came from [their AI client](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app) is signed in and never gets back to it.

An app on a phone signs in through [`native`](https://github.com/ShivaeDev/platform/tree/main/packages/native#connect-the-host).

An app that has no jobs has to remove expired sessions itself, with `sweepExpiredSessions(AppAuth)` from `@shivaedev/identity/server/better-auth/sweepExpiredSessions.ts`.

## Ask who is calling

| The module declares              | Its operations read          | Who gets in                               |
| -------------------------------- | ---------------------------- | ----------------------------------------- |
| `middleware: AuthenticatedUser`  | `SessionUser`, `Identity`    | signed-in people                          |
| `subject: selfSubject`           | `Subject`, and the two above | signed-in people, each for their own data |
| `middleware: MaybeAuthenticated` | `OptionalIdentity`           | everybody; it is `None` for a visitor     |

Use `subject` when an operation works on somebody's data. `(yield* Subject).id` is the person whose data it is, and the same operation later works for a coach or a parent who [acts for them](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/acting-for-others.md).

Yield the caller in the operation, or in a function that operations share, instead of passing an id along. A [service](https://github.com/ShivaeDev/platform/tree/main/packages/service#readme) is built once for everybody, so it gets the values it works with, such as an address.

The caller is read from the database for each request, so a new role or a sign-out counts at once. A screen that is already open keeps what it shows until the next change or request, and then shows nothing new to somebody who lost their access.

## Let only some people do something

Declare a permission, give it to roles, and name both the roles and the role of a new person in `defineAuth`:

```ts
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { AssignRoles } from "@shivaedev/identity/roles.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

export const PublishNotes = permission("notes.publish");
export const Member = role("member", [PublishNotes]);
export const Owner = role("owner", [PublishNotes.any, AssignRoles]);

export const AppAuth = defineAuth({
	defaultRole: Member.name,
	options: { emailAndPassword: { enabled: true } },
	roles: roleSet(Member, Owner),
});
```

The role is a column of the user table, so [write a migration](#change-your-auth-options-later). It gives the default role to everybody who has none.

To keep a whole module or one operation to people with a permission, write `middleware: permissionMiddleware(PublishNotes)` from `@shivaedev/identity/permissionMiddleware.ts` in place of `AuthenticatedUser`.

**The middleware does not know whose record it is.** When that matters, ask inside the operation. `PublishNotes` is enough for a person's own note, and somebody else's needs `PublishNotes.any`:

```ts
import { requirePermission } from "@shivaedev/identity/server/requirePermission.ts";

const user = yield* SessionUser;
yield* requirePermission(note.authorId === user.id ? PublishNotes : PublishNotes.any);
```

In the browser a [page or a part](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md) says `who: PublishNotes`. In React, [`useCan`](https://github.com/ShivaeDev/platform/tree/main/packages/react#who-may-open-it) hides what a person may not use.

## Give people roles

**The first owner** comes from a command that you run once. Name the role in `src/server/main.ts` with `admin: Owner.name`, then:

```sh
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-unique-password' node src/server/main.ts admin
```

Against a database that is not on your machine it also needs the web server's `PUBLIC_URL` and `BETTER_AUTH_SECRET`. An account that exists keeps its password and gets the role, but only if its address is confirmed, because anybody could have signed up with yours.

**Everybody else** gets a role on their page under [People](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what) in the admin area, which needs `AssignRoles`. Your own code calls `assignRole(AppAuth, userId, Owner.name)` from `@shivaedev/identity/server/better-auth/assignRole.ts`. **It does not ask who is calling,** so check that first.

**Demo people on your own computer** come from `defineSeed` in `@shivaedev/identity/server/better-auth/defineSeed.ts`, as in the [starter](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/seed.ts). Its `run` is an Effect that runs as each of them, so make their first data there with your own commands. It refuses a database on any other computer.

## Decide who may sign in

Everybody may sign up until you say otherwise. [Who may sign in](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/who-may-sign-in.md) shows how to admit only the accounts on a list, how to give some of them a role, and how to ask a rule of your own, such as "only members".

## Build the account pages

People change their name, address and password, take a copy of their data and delete their account on a page that is ready, in [`account`](https://github.com/ShivaeDev/platform/tree/main/packages/account#readme) for Effect UI and in [React's session guide](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#the-account-page). It needs this module on the server:

```ts
import { Account } from "@shivaedev/identity/Account.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const accountRegistration = { module: Account } satisfies AppModule;
```

A new email address also needs `user: { changeEmail: { enabled: true } }` in the options, and the mails need [`authEmailQueue`](https://github.com/ShivaeDev/platform/tree/main/packages/email#send-better-auths-emails). **A person gets at most one mail of a kind per minute.** Asking again within it succeeds and sends nothing, so don't write "We sent it again".

A page of your own runs the commands in `makeAuth().actions`:

- `signUp` answers `{ signedIn: false }` when the person has to confirm their address first.
- After `changeName` run `session.refresh`, or the app keeps the old name.
- `changePassword` and `resetPassword` sign out the person's other devices, stop the notifications there and end what their AI clients and personal tokens may do.
- A refusal has a `code` from `AuthFailureCode` in `@shivaedev/identity/client/AuthFailureCode.ts` and its own sentence, which stands at the right field.

[A person's data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md) shows how to hand over what other people still need when an account goes. [A person's day](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md) keeps their time zone.

## Point your tables at a person

Reference the user table in the migration, and mark the field in the model with `owner`:

```ts
import { userReference } from "@shivaedev/identity/server/better-auth/userReference.ts";

yield* sql`create table notes (
	id serial primary key,
	title text not null,
	user_id text not null references ${sql(userReference.table)} (${sql(userReference.column)}) on delete cascade
)`;
yield* sql`create index on notes (user_id)`;
```

```ts
import { owner } from "@shivaedev/sql/owner.ts";

// in the Model of a note
userId: owner(Schema.String),
```

The mark says that the row is the person's: it goes when they delete their account, and it is in the copy of their data. For a row that others keep, such as "last changed by", leave the mark out and use a nullable column with `on delete set null`. **A column that has neither stops every account deletion and every copy,** and only the log names it. So check it in a story, as the [starter](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/accountData.spec.ts) does.

To show who wrote something, ask for the names instead of reading the user table:

```ts
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";

const authors = yield* (yield* UserDirectory).names(notes.map((note) => note.userId));
```

It answers a `Map` from id to name. Whoever deleted their account is not in it, so choose what your screen says then: `authors.get(note.userId) ?? "Somebody who left"`. To write to people, `addresses` gives their email addresses in the same way, without guests. An app whose `auth` has roles has this service everywhere, in its jobs too.

## Start from the last session

Somebody who comes back sees the app at once, while the server checks their session. For that the browser keeps the person's id, name, email address and permissions, never the login itself. A session ends after 90 days in which the person did not open the app.

## Change your auth options later

A plugin, a new field of the user or the first roles need new columns. After you have changed `AppAuth`, bring your local database up to date and write one more migration:

```sh
pnpm migrate
node src/server/main.ts auth-migration > src/server/migrations/0006_auth_roles.ts
pnpm migrate
```

Never edit an older one: it has run in production. Until the new one has run, the web server does not start. The same [story](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/accountData.spec.ts) tells you before you deploy which columns are missing.

## When sign-in fails

| You see                                            | Why                                                                                |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| The server stops with `AuthUnavailable`            | Mostly a column is missing: [write the migration](#change-your-auth-options-later) |
| `INVALID_ORIGIN`, or `Forbidden` for every request | People open the app at an address that is not `PUBLIC_URL`. The log names it       |
| `RATE_LIMITED` for everybody at once               | The server takes your proxy for the visitor: set `TRUSTED_PROXY`                   |
| `invalid_code` after Google or another provider    | The provider refused your secret or did not answer. The log has its reason         |
| `AUTH_UNAVAILABLE`, or 503 from `/api/auth`        | The database did not answer, or a hook of yours failed. The log has the reason     |
| 404 from `/api/auth`                               | Your options do not turn that part of Better Auth on                               |

When your server answers on two addresses, such as `example.com` and `www.example.com`, let [one lead to the other](https://github.com/ShivaeDev/platform/tree/main/packages/server#serve-your-pages). A website that is served from elsewhere goes into [the list of origins](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/other-origins.md).

## When you need more

- [Let strangers try your app](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) without an address or a password
- [Without Better Auth or without the app host](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/own-host.md)
- [Keep the auth tables you have](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/existing-users.md)
- [Let people see and disconnect their AI clients](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), or [give a program a token](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/personal-tokens.md)

## Test it

A story starts with a person who is signed in, or plays a whole sign-in with a provider that runs on your computer: [Sign-in](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md) in `@shivaedev/test-kits`.

## Install

```sh
pnpm add @shivaedev/identity better-auth effect
```

Without Better Auth, leave `better-auth` out.
