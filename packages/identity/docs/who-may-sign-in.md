# Who may sign in

For an app that is not open to everybody.

## Let nobody sign up

For an app where one person looks after what strangers send in. Set `disableSignUp` in `AppAuth`, make the accounts with `pnpm admin:create`, and take the sign-up page out of the app:

```ts
emailAndPassword: { disableSignUp: true, enabled: true },
```

Leave `providers` empty as well, because a first sign-in with Google also makes an account.

The next two parts are about people who sign in with GitHub or another provider.

## Admit the accounts on a list

```ts
import { allowedAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";

const { routes, sessions } = yield* betterAuthMount(AppAuth, { signIn: { accounts: allowedAccounts } });
```

`AUTH_ALLOWED_ACCOUNTS` lists `provider:number`, separated by commas: `github:1001,github:1002`. GitHub shows the number of an account at `https://api.github.com/users/<name>`.

- **Somebody who is not on the list** comes back to your sign-in page with `error=sign_in_refused` in the address. No account is created.
- **Nobody can sign up with a password,** because such an account is on no list.
- **Somebody you take off the list** is signed out at their next request after the server has restarted.

## Give a role to the accounts on a list

```ts
import { Config } from "effect";
import { accountRoleSeed } from "@shivaedev/identity/server/better-auth/adapters/accountRoleSeed.ts";
import { ProviderAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";

const owners = Config.schema(ProviderAccounts, "AUTH_OWNER_ACCOUNTS").pipe(Config.withDefault([]));

const mounted = yield* betterAuthMount(AppAuth, { roleSeed: accountRoleSeed(AppAuth, Owner.name, owners) });
```

They get the role when the server starts, or at their first sign-in. **Taking somebody off this list does not take the role away.** Take them off, restart the server, and then change the role on their page in the admin area. As long as they are on the list, every start and sign-in gives it back.

## Ask a rule of your own

A rule is an Effect that runs before each sign-in and fails to refuse it. `Memberships` is a service of your app:

```ts
const mounted = yield* betterAuthMount(AppAuth, {
	databaseHooks: {
		session: {
			create: {
				before: ({ userId }) =>
					Effect.gen(function* () {
						const memberships = yield* Memberships;
						if (!(yield* memberships.includes(userId))) {
							return yield* Effect.fail({ code: "MEMBERS_ONLY", message: "Only members can sign in." });
						}
					}),
			},
		},
	},
});
```

**This rule is asked at sign-in only,** so somebody who loses their membership stays signed in until their session ends. In the browser the command fails with the code `UNKNOWN`, and the error in its `cause` carries your `code` and `message`. What a hook writes to the database stays, even when it then refuses.

## Read which accounts a person has

Every operation of a signed-in person can ask, and so can a [tool for AI clients](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#readme). `accountId` is the same number as in the lists:

```ts
import { LinkedAccounts } from "@shivaedev/identity/identity.ts";

const accounts = yield* (yield* LinkedAccounts).list;
const gitHub = accounts.find(({ providerId }) => providerId === "github");
```
