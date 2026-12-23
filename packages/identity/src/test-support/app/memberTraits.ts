import { Config, type Duration, Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { mintUser, signedInUser, signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { accountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import { ProviderAccounts } from "#server/better-auth/allowedAccounts.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { accountOf, emailOf, gitHubAccount, mintGitHubMember } from "#test/app/people.ts";
import { type AppRole, Roles, RolesGivenElsewhere } from "#test/app/roles.ts";
import { started } from "#test/app/state.ts";
import { app, configured } from "#test/app/story.ts";

export function signedInAs(people: Readonly<Record<string, string>>) {
	const line = Object.entries(people).map(([name, role]) => `${name} is signed in as ${role}`);
	return app.trait("accounts", line.join(", "), function* (state) {
		for (const [name, role] of Object.entries(people)) {
			state.accounts.set(name, yield* mintGitHubMember(started(state), name, { role }));
		}
	});
}

export function secondDevice(name: string, label: string, after: Duration.Input = 0) {
	return app.trait("accounts", `${String(after)} later ${name} signs in again as ${label}`, function* (state) {
		const { user } = state.accounts.get(name) ?? (yield* Effect.die(`${name} has no first device`));
		yield* TestClock.adjust(after);
		state.accounts.set(label, accountOf(yield* signInAgain(started(state).fixtures, user.id)));
	});
}

export function withoutRole(...names: string[]) {
	return app.trait("accounts", `a half-done migration left no role for ${names.join(" and ")}`, (state) =>
		Effect.gen(function* () {
			const storage = yield* authTestDatabase;
			yield* Effect.forEach(names, (name) => storage.omitRole(state.accounts.get(name)?.user.id ?? name));
		}),
	);
}

export const beforeRoles = app.trait("accounts", "the database is from before the app had roles", () =>
	Effect.flatMap(authTestDatabase, (storage) => storage.omitRoleColumn),
);

export function seedsRole(role: AppRole, entries: string) {
	return configured(`the accounts in AUTH_OPERATOR_ACCOUNTS, now ${JSON.stringify(entries)}, become ${role}`, (settings) => {
		settings.env.AUTH_OPERATOR_ACCOUNTS = entries;
		const accounts = Config.schema(ProviderAccounts, "AUTH_OPERATOR_ACCOUNTS").pipe(Config.withDefault([]));
		settings.mount = { ...settings.mount, roleSeed: accountRoleSeed({ options: settings.base, roles: Roles }, role, accounts) };
	});
}

export const rolesGivenElsewhere = configured("no role of the app assigns roles, and owners may delete users", (settings) => {
	settings.roles = RolesGivenElsewhere;
});

export const encryptsTokens = configured("the app encrypts the tokens of its providers", (settings) => {
	settings.options = { ...settings.options, account: { "encryptOAuthTokens": true } };
});

// Minted through the running app, so its sign-in hooks and its role seed see the member as they see a real one.
export function mintedThroughApp(...names: string[]) {
	return app.trait("accounts", `${names.join(" and ")} are minted through the running app`, function* (state) {
		for (const name of names) {
			const minted = yield* signedInUser(started(state).auth, { email: emailOf(name), name, providerAccounts: [gitHubAccount(name)] });
			state.accounts.set(name, accountOf(minted));
		}
	});
}

export function mintedFromDeclaration(name: string) {
	return app.trait("accounts", `${name} is minted from the app's declaration with a GitHub token and its scopes`, function* (state) {
		const { baseUrl, declaration } = started(state);
		const providerAccounts = [{ ...gitHubAccount(name), scopes: ["repo", "read:org"] }];
		state.accounts.set(name, accountOf(yield* mintUser(declaration, { origin: baseUrl }, name, { providerAccounts })));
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
		settings.roles = undefined;
		settings.options = { ...settings.options, user: { additionalFields: { permissions: { required: false, type: "json" } } } };
		return Effect.flatMap(authTestDatabase, (storage) => storage.addPermissionsColumn);
	},
);
