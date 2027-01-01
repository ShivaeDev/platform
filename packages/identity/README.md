# @shivaedev/identity

Lets people sign in to your app, and tells every operation who is calling and what they may do. Accounts, passwords and sessions come from [Better Auth](https://better-auth.com) and live in your own PostgreSQL.

You declare sign-in once:

```ts
// src/server/AppAuth.ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

export const AppAuth = defineAuth({ options: { emailAndPassword: { enabled: true } } });
```

The web server mounts it:

```ts
// src/server/web.ts
import { Effect } from "effect";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import type { WebOptions } from "@shivaedev/server/WebOptions.ts";
import { AppAuth } from "#server/AppAuth.ts";

export const web = Effect.gen(function* () {
	const { routes, sessions } = yield* betterAuthMount(AppAuth);
	return { assets: { root: "dist" }, routes, sessions } satisfies WebOptions;
});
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

[Start your app](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app) shows the file that starts `web`.

## Add sign-in to your app

An app from create-app has all of this already.

1. **Set two variables.** `BETTER_AUTH_SECRET` signs the sessions: make one with `openssl rand -base64 32`. `PUBLIC_URL` is the address people open, such as `https://notes.example.com`. With `pnpm dev` you can leave `PUBLIC_URL` out.

2. **Create the tables.** Write `auth: AppAuth` in your [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app). This compares your database with it and prints a migration for what is missing. Save that among your numbered migrations, read it and run it:

   ```sh
   node src/server/main.ts auth-migration > src/server/migrations/0001_auth.ts
   pnpm migrate
   ```

3. **Sign in from the browser.** `accountClient` makes commands of the calls of Better Auth's client, and `authSession` reads who is signed in:

   ```ts
   import { createAuthClient } from "better-auth/react";
   import { accountClient } from "@shivaedev/identity/client/account.ts";
   import { authSession } from "@shivaedev/identity/client/adapters/authSession.ts";

   const client = createAuthClient({ baseURL: window.location.origin });

   export const account = accountClient(client);
   export const readSession = authSession((signal) => client.getSession({ fetchOptions: { signal } }));
   ```

   React's [session guide](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md) has `makeAuth`, which does this in one call, and the sign-in page, the sign-out button and the signed-in app.

   Each call of the account client, and every other `authCall`, counts as a running [command](https://github.com/ShivaeDev/platform/blob/main/packages/contract/README.md), so the page does not reload or restart for a new version in the middle of a sign-in.

For **sign-in with Google**, write `providers: ["google"]` in `defineAuth`. [Sign in with Google](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/google.md) says where the two keys come from and which account somebody reaches. For GitHub or another provider, declare it in the options as Better Auth describes and call `client.signIn.social` in an `authCall` from `@shivaedev/identity/client/adapters/authCall.ts`, which turns any call of the client into an Effect. Only the addresses that your options need exist under `/api/auth`; every other one answers 404.

In an app that [lets AI clients in](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), somebody may come to the sign-in page from their program. `signIn` and `signUp` of the account client lead them on to its question by themselves. A sign-in with a username does the same when its input goes through `continuedSignIn` from `@shivaedev/identity/client/adapters/continuedSignIn.ts`:

```ts
const signInByName = authCall((input: { readonly username: string; readonly password: string }, signal) =>
	client.signIn.username(continuedSignIn(input), { signal }),
);
```

Sessions that have expired stay in the table until something removes them. With `auth` in the description the framework [removes them every day](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs). An app that has no jobs runs `sweepExpiredSessions(AppAuth)` from `@shivaedev/identity/server/better-auth/sweepExpiredSessions.ts` itself.

## Ask who is calling

| The module declares              | Its operations read          | Who gets in                               |
| -------------------------------- | ---------------------------- | ----------------------------------------- |
| `middleware: AuthenticatedUser`  | `SessionUser`, `Identity`    | signed-in people                          |
| `subject: selfSubject`           | `Subject`, and the two above | signed-in people, each for their own data |
| `middleware: MaybeAuthenticated` | `OptionalIdentity`           | everybody; it is `None` for a visitor     |

**A module declares one of them.** Without it, `webHost` is a type error that names the calls, because its commands would be open to everybody. Only an app with the loopback policy, which has no sessions, leaves it out.

`SessionUser` has `id`, `name`, `email`, `emailVerified` and, in an app with roles, `role` and `permissions`. It is read from the database for each request, so a changed name or role counts at once.

Yield the caller in the operation, or in a function that operations share, instead of passing an id along. A [service](https://github.com/ShivaeDev/platform/tree/main/packages/service#readme) is built once for everybody, so it gets the values it works with, such as an address.

Use `subject` when an operation works on somebody's data. `(yield* Subject).id` is the person whose data it is, and the same operation later works for a coach or a parent who [acts for them](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/acting-for-others.md).

Everybody else is refused before the operation runs:

| The caller                                      | The client receives                                |
| ----------------------------------------------- | -------------------------------------------------- |
| is not signed in, or was signed out             | `Unauthorized`, and the app shows the sign-in page |
| lacks a permission                              | `Forbidden`                                        |
| comes from a website that is not yours          | `Forbidden`                                        |
| is signed in while the database does not answer | `AuthUnavailable`; they stay signed in             |

**A screen that is already open keeps what it shows.** Somebody who was signed out on another device sees the last answers until the next change or request. Neither of the two reaches them any more.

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

To keep a whole module or one operation to people with a permission, name the permission in place of `AuthenticatedUser`:

```ts
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";

middleware: permissionMiddleware(PublishNotes),
```

The server refuses everybody else; the module's registration needs nothing for it.

When it depends on the record, ask inside the operation. `PublishNotes` is enough for a person's own note, and somebody else's needs `PublishNotes.any`:

```ts
import { requirePermission } from "@shivaedev/identity/server/requirePermission.ts";

const user = yield* SessionUser;
yield* requirePermission(note.authorId === user.id ? PublishNotes : PublishNotes.any);
```

In the browser, [`useCan`](https://github.com/ShivaeDev/platform/tree/main/packages/react#who-may-open-it) hides what a person may not use. The server asks again for every request.

## Give people roles

**The first owner** comes from a command that you run once. Name the role in `src/server/main.ts` with `admin: Owner.name`, then:

```sh
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-unique-password' node src/server/main.ts admin
```

Against a database that is not on your machine it also needs the web server's `PUBLIC_URL` and `BETTER_AUTH_SECRET`. An account that exists keeps its password and gets the role, but only if its address is confirmed: anybody could have signed up with yours.

**Everybody else** gets a role on their page under [People](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what) in the admin area, which needs `AssignRoles`. Your own code calls `assignRole(AppAuth, userId, Owner.name)` from `@shivaedev/identity/server/better-auth/assignRole.ts`; ask who may do that before you call it. Neither takes the role from the last person who can give roles.

**Demo people on your own computer** come from `defineSeed`. It creates them, gives them their role and runs your Effect as each of them, and it refuses a database on any other computer:

```ts
import { Effect, Redacted } from "effect";
import { defineSeed } from "@shivaedev/identity/server/better-auth/defineSeed.ts";

export const seed = defineSeed(AppAuth, {
	users: [{ email: "ada@demo.test", name: "Ada", password: Redacted.make("local-demo-password"), role: Member.name }],
	run: Effect.gen(function* () {
		const { name } = yield* SessionUser;
		yield* Effect.logInfo(`Add notes for ${name}`);
	}),
});
```

When it runs your app's own commands, give it the services of their modules. The database is there already:

```ts
run: Start.run({ name: "Third floor" }).pipe(Effect.provide(Layer.mergeAll(flatRegistration.services, SecureRandom.layerWebCrypto))),
```

## Decide who may sign in

Everybody may sign up until you say otherwise. To admit only some accounts of GitHub or another provider, pass a list:

```ts
import { allowedAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";

const mounted = yield* betterAuthMount(AppAuth, { signIn: { accounts: allowedAccounts } });
```

`AUTH_ALLOWED_ACCOUNTS=github:1001,github:1002` is that list. [Who may sign in](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/who-may-sign-in.md) says how to write it and what somebody else sees. It also gives roles in the same way, and shows a rule of your own, such as "only members".

## Build the account pages

The page of a signed-in person is ready. On Effect UI, [`account`](https://github.com/ShivaeDev/platform/tree/main/packages/account#readme) has it and the pages to sign in. In React, [`AccountSection` and `DataSection`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#the-account-page) change the name, the email address and the ways to sign in, give out a copy of the data and delete the account. Both need this module on the server:

```ts
import { Account } from "@shivaedev/identity/Account.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const accountRegistration = { module: Account } satisfies AppModule;
```

For the other pages, and for one of your own, each command of `accountClient` goes into a form as it is, for example `useCreate(useAuth().changePassword, …)` with [`useAuth`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md) in React. Passwords are `Redacted`:

| What the person does                 | The command                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------------- |
| signs up                             | `signUp`. It answers `{ signedIn: false }` when they must confirm their address first |
| signs in, signs out                  | `signIn`, `signOut`                                                                   |
| asks for the confirmation mail again | `sendConfirmation`                                                                    |
| confirms their address               | `confirmEmail` with the token of the link. React's `confirmEmailPage` does it         |
| changes their name                   | `changeName`, then `session.refresh`                                                  |
| changes their password               | `changePassword`. It signs out their other devices and stops the notifications there  |
| changes their email address          | `changeEmail`, with the current password                                              |
| forgot it, and asks for a link       | `requestPasswordReset`                                                                |
| chooses a new one after the link     | `resetPassword` with its token. It ends all their sessions and notifications          |

`signUp`, `sendConfirmation` and `changeEmail` take a `callbackURL`, the page that the link in the mail leads to. `signIn` takes none: when it succeeds, the app goes on to the page the person came for. With an auth client of your own instead of React's `makeAuth`, call `useSessionRecheck()` then.

**A refusal** brings its own sentence, at the field that it is about. To say it in your words, choose them by its `code`:

```tsx
const signUp = useCreate(useAuth().signUp, {
	failures: { Conflict: ({ code }) => ({ field: "email", message: words[code] ?? "Choose another address." }) },
	initialValues: { email: "", name: "", password: Redacted.make("") },
});
```

The codes to tell apart are `INVALID_EMAIL_OR_PASSWORD`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`, `INVALID_TOKEN` for a link that is spent, and `INVALID_USER` for one that belongs to another account than the one that is signed in.

**The mails** behind these calls are declared once, with [`authEmailQueue`](https://github.com/ShivaeDev/platform/tree/main/packages/email#send-better-auths-emails), and given to the mount as `emails`. A person gets at most one mail of a kind per minute; asking again within it succeeds and sends nothing. Only a second ask for a new address is refused with `RATE_LIMITED`, because the mail that is on its way leads to the first one. When the mail could not be sent, their next try sends one. The host creates the table for this count.

**A new email address** needs `user: { changeEmail: { enabled: true } }` in the options. Somebody whose old address is confirmed first agrees by a link sent there, and then confirms the new one by a link sent to it. Somebody whose old address was never confirmed only confirms the new one. The address changes with that last link and counts as confirmed. An app without this option leaves `changeEmail` out of its `actions`.

**Deleting the account** asks for the password, and removes the account and every row that [belongs to the person](#point-your-tables-at-a-person). A page of your own takes the module's contract from `@shivaedev/identity/generated/Account.ts` and runs it through React's [`useLeaveSession`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#sign-out). A wrong password shows at the password field. The last person who can give roles is asked to pass that on first. Somebody who has no password types their address instead, and must have signed in within the last day.

**The AI clients a person connected** are listed and disconnected by another ready module, `ConnectedClients`. [Let people see and disconnect their clients](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/disconnect.md) shows how to add it. [Personal tokens](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/personal-tokens.md) are for programs that cannot sign in.

[A person's data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md) shows how to hand over what other people still need, and how to give people a copy of their data. [A person's day](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md) keeps their time zone.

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
import { Schema } from "effect";
import { Model } from "effect/schema";
import { owner } from "@shivaedev/sql/owner.ts";

export class Note extends Model.Class<Note>("Note")({
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	title: Schema.String,
	userId: owner(Schema.String),
}) {}
```

The mark says that the row is the person's: it goes when they delete their account, and it is in the copy of their data. For a row that others keep, such as "last changed by", leave the mark out and use a nullable column with `on delete set null`. **A column that has neither stops every account deletion,** with an error in the log that names it. [Personal data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md#know-that-no-column-is-forgotten) has the one exception. Check it in a story, as the [starter](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/accountData.spec.ts) does.

To show who wrote something, ask for the names. The user table itself is not for your queries:

```ts
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";

const authors = yield* (yield* UserDirectory).names(notes.map((note) => note.userId));
```

It takes the ids as they come, doubled or not, and answers a `Map` from id to name. Whoever deleted their account is not in it, so choose what your screen says then: `authors.get(note.userId) ?? "Somebody who left"`. The web server and the worker of an app whose description names `auth` with roles provide it, so an operation and a job use it without any line in the module's registration, and a job can read the address to mail with `user(userId)`.

To write to people, `addresses` takes ids in the same way and answers a `Map` from id to email address. Guests and people who left are not in it.

## Start from the last session

Somebody who comes back sees the app at once, because React's [`authSession`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#know-who-is-signed-in) starts from the last session. The session is checked in the background.

The browser keeps the person's id, name, email address, whether they confirmed it, their permissions and when the session ends, never the login itself. A screen that shows another field of theirs reads it with a query. After a sign-out on another device, this one still opens the app until the check has answered; the server refuses every request meanwhile.

A person stays signed in until they have not opened the app for 90 days. Their sessions end sooner when they sign out, choose a new password or delete their account, and when somebody who manages people ends them. Somebody who loses a phone chooses a new password on another device, which signs the phone out.

## Sign in on the phone

An app that is installed on a phone does not come from your website, so its origins go into `defineAuth` as `nativeOrigins`. [`@shivaedev/native`](https://github.com/ShivaeDev/platform/tree/main/packages/native#connect-the-host) knows them and does the rest. For a website on another address, or a phone shell that you built yourself, read [Other origins](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/other-origins.md).

## Change your auth options later

A plugin, a new field of the user or the first roles need new columns. After you have changed `AppAuth`, bring your local database up to date and write one more migration:

```sh
pnpm migrate
node src/server/main.ts auth-migration > src/server/migrations/0006_auth_roles.ts
pnpm migrate
```

Never edit an older one: it has run in production. Until the new one has run, the web server does not start.

A story can say what is missing before you deploy. `assertBetterAuthSchema(AppAuth)` from `@shivaedev/identity/server/better-auth/assertSchema.ts` fails with every table and column that your migrations do not create.

## When sign-in fails

| You see                                            | Why                                                                                |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| The server stops and names `PUBLIC_URL`            | A deployment has to know its address                                               |
| The server stops with `AuthUnavailable`            | Mostly a column is missing: [write the migration](#change-your-auth-options-later) |
| `INVALID_ORIGIN`, or `Forbidden` for every request | People open the app at an address that is not `PUBLIC_URL`. The log names it       |
| `RATE_LIMITED`                                     | Too many attempts from one address                                                 |
| `RATE_LIMITED` for everybody at once               | The server takes your proxy for the visitor: set `TRUSTED_PROXY`                   |
| `invalid_code` after Google or another provider    | The provider refused your secret or did not answer. The log has its reason         |
| `AUTH_UNAVAILABLE`, or 503 from `/api/auth`        | The database did not answer, or a hook of yours failed. The log has the reason     |
| 404 from `/api/auth`                               | Your options do not turn that part of Better Auth on                               |

When your server answers on two addresses, such as `example.com` and `www.example.com`, let [one lead to the other](https://github.com/ShivaeDev/platform/tree/main/packages/server#serve-your-pages). A website that is served from elsewhere goes into [the list of origins](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/other-origins.md).

## When you need more

- [Let strangers try your app](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) without an address or a password
- [Without Better Auth or without the app host](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/own-host.md)
- [Keep the auth tables you have](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/existing-users.md)
- [Sign AI clients in, and disconnect them](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/disconnect.md)

## Test it

A story starts with a person who is signed in, or plays a whole sign-in with a provider that runs on your computer: [Sign-in](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md) in `@shivaedev/test-kits`.

## Install

```sh
pnpm add @shivaedev/identity better-auth effect
```

Without Better Auth, leave `better-auth` out.
