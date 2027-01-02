# Who may sign in

For an app that is not open to everybody.

## Let nobody sign up

For a club, or an app where one person looks after what strangers send in. Write `signUp: false` in `AppAuth`, beside the options:

```ts
export const AppAuth = defineAuth({
	defaultRole: User.name,
	options: { emailAndPassword: { enabled: true } },
	providers: ["google"],
	roles: AppAccess,
	signUp: false,
});
```

That closes every way: a password, Google and [a code from a mail](sign-in-with-a-code.md). Who has an account gets in with each of them. Take the sign-up page out of the app.

Make yourself the owner with `pnpm admin:create`, and nobody else, because everybody it makes gets that role. A command of your app adds the others, with the default role. It asks first who is calling, and no mail tells them:

```ts
import { UserProvisioning } from "@shivaedev/identity/server/UserProvisioning.ts";

yield* requirePermission(AssignRoles);
const { id } = yield* (yield* UserProvisioning).findOrCreateUser({ email, name });
```

The `registration.ts` of its module provides the service. Without it the app does not compile, and the error is long:

```ts
import { mountedUserProvisioning } from "@shivaedev/identity/server/better-auth/mountedUserProvisioning.ts";

export const membersRegistration = { services: mountedUserProvisioning(AppAuth) } satisfies AppModule;
```

The form for it fits [above the list of people](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#admin-pages), which shows the new member at once.

The next two parts are about people who sign in with GitHub or another provider.

## Admit the accounts on a list

```ts
import { allowedAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";

const { routes, sessions } = yield* betterAuthMount(AppAuth, { signIn: { accounts: allowedAccounts } });
```

`AUTH_ALLOWED_ACCOUNTS` lists `provider:number`, separated by commas: `github:1001,github:1002`. GitHub shows the number of an account at `https://api.github.com/users/<name>`.

- **Somebody who is not on the list** comes back to your sign-in page with `error=sign_in_refused` in the address. No account is created.
- **Nobody new gets in with a password or a code,** because such an account is on no list.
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

**This rule is asked at sign-in only,** so somebody who loses their membership stays signed in until their session ends. Whoever types a password or a code reads your `message` on the page. In the browser the command fails with the code `UNKNOWN`, and the error in its `cause` carries your `code` and `message`. What a hook writes to the database stays, even when it then refuses.

## Read which accounts a person has

Every operation of a signed-in person can ask, and so can a [tool for AI clients](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#readme). `accountId` is the same number as in the lists:

```ts
import { LinkedAccounts } from "@shivaedev/identity/identity.ts";

const accounts = yield* (yield* LinkedAccounts).list;
const gitHub = accounts.find(({ providerId }) => providerId === "github");
```
