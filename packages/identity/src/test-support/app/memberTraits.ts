import { Config, type Duration, Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { mintUser, signedInUser, signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { accountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import { ProviderAccounts } from "#server/better-auth/allowedAccounts.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { accountOf, emailOf, gitHubAccount } from "#test/app/people.ts";
import { type AppRole, Roles, RolesGivenElsewhere } from "#test/app/roles.ts";
import { changeSettings } from "#test/app/settings.ts";
import { started } from "#test/app/state.ts";
import { accounts, app, configured } from "#test/app/story.ts";

export function secondDevice(name: string, label: string, after: Duration.Input = 0) {
	return app.trait("accounts", `${String(after)} later ${name} signs in again as ${label}`, function* (state) {
		const { user } = state.accounts.get(name) ?? (yield* Effect.die(`${name} has no first device`));
		yield* TestClock.adjust(after);
		state.accounts.set(label, accountOf(yield* signInAgain(started(state).fixtures, user.id)));
	});
}

export function withoutRole(...names: string[]) {
	return app.trait("accounts", `a half-done migration left no role for ${names.join(" and ")}`, function* (state) {
		const storage = yield* authTestDatabase;
		yield* Effect.forEach(names, (name) => storage.omitRole(state.accounts.get(name)?.user.id ?? name));
	});
}

export const beforeRoles = app.trait("accounts", "the database is from before the app had roles", () =>
	Effect.flatMap(authTestDatabase, (storage) => storage.omitRoleColumn),
);

export function seedsRole(role: AppRole, entries: string) {
	const listed = Config.schema(ProviderAccounts, "AUTH_OPERATOR_ACCOUNTS").pipe(Config.withDefault([]));
	return app.trait("configured", `the accounts in AUTH_OPERATOR_ACCOUNTS, now ${JSON.stringify(entries)}, become ${role}`, ({ settings }) =>
		changeSettings(settings, {
			env: { "AUTH_OPERATOR_ACCOUNTS": entries },
			mount: { roleSeed: accountRoleSeed({ options: settings.base, roles: Roles }, role, listed) },
		}),
	);
}

export const rolesGivenElsewhere = configured("no role of the app assigns roles, and owners may delete users", { roles: RolesGivenElsewhere });
export const encryptsTokens = configured("the app encrypts the tokens of its providers", {
	options: { account: { "encryptOAuthTokens": true } },
});

// Minted through the running app, so its sign-in hooks and its role seed see the member as they see a real one.
export function mintedThroughApp(...names: string[]) {
	return accounts(names, "are minted through the running app", ({ auth }, name) =>
		Effect.map(signedInUser(auth, { email: emailOf(name), name, providerAccounts: [gitHubAccount(name)] }), accountOf),
	);
}

export function mintedFromDeclaration(name: string) {
	return accounts([name], "is minted from the app's declaration with a GitHub token and its scopes", ({ baseUrl, declaration }) => {
		const providerAccounts = [{ ...gitHubAccount(name), scopes: ["repo", "read:org"] }];
		return Effect.map(mintUser(declaration, { origin: baseUrl }, name, { providerAccounts }), accountOf);
	});
}

export function chosenUsername(name: string, spelling: string) {
	return app.trait("accounts", `${name} chose the username ${spelling}`, (state) =>
		Effect.promise(async () => {
			const { internalAdapter } = await started(state).fixtures.$context;
			await internalAdapter.updateUser(state.accounts.get(name)?.user.id ?? name, { displayUsername: spelling, username: spelling.toLowerCase() });
		}),
	);
}

export const ownPermissionsField = app.trait(
	"configured",
	"the app has no roles, and a person may write the field permissions of their own record",
	({ settings }) => {
		changeSettings(settings, { options: { user: { additionalFields: { permissions: { required: false, type: "json" } } } }, roles: undefined });
		return Effect.flatMap(authTestDatabase, (storage) => storage.addPermissionsColumn);
	},
);
