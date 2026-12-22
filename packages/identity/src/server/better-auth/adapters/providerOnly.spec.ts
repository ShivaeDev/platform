import { admin } from "better-auth/plugins/admin";
import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { providerOnly, withoutPreset } from "#test/better-auth/providerOnly.ts";

const closedEndpoints = [
	["/sign-in/email", "POST"],
	["/sign-up/email", "POST"],
	["/request-password-reset", "POST"],
	["/reset-password", "POST"],
	["/change-password", "POST"],
	["/verify-password", "POST"],
	["/change-email", "POST"],
	["/send-verification-email", "POST"],
	["/verify-email", "GET"],
	["/sign-in/magic-link", "POST"],
	["/magic-link/verify", "GET"],
	...Object.values(admin().endpoints).map(({ options, path }) => [path, options.method] as const),
] as const;

providerOnly.it(
	"the provider-only mount answers 404 on every password and email endpoint and on every endpoint of the admin plugin, even to an administrator",
	[],
	function* ({ call }) {
		const answers = yield* Effect.forEach(closedEndpoints, ([path, method]) =>
			Effect.map(call(path, method), ({ status }) => ({ method, path, status })),
		);

		expect(answers.filter(({ status }) => status !== HttpStatus.fromLiteral("NotFound"))).toStrictEqual([]);
	},
);

providerOnly.it("without the preset an administrator still lists the users", [withoutPreset], function* ({ call }) {
	expect(yield* call("/admin/list-users", "GET")).toMatchObject({ body: { users: [{ name: "alice" }] }, status: HttpStatus.fromLiteral("OK") });
});

const credentials = [
	{ accountId: "123", hasAccessToken: false, hasIdToken: false, hasPassword: false, hasRefreshToken: false, providerId: "github" },
];

providerOnly.it(
	"provider-only GitHub sign-in keeps credentials and account cookies out while running account hooks",
	[],
	function* ({ accountHookCalls, browserCookieNames, session, signIn, storedProviderAccounts }) {
		yield* signIn();

		yield* outcomes([
			["session", () => session(), "Alice"],
			["stored credentials", () => storedProviderAccounts(), credentials],
			["browser cookies", () => browserCookieNames(), ["better-auth.session_token"]],
			["account hooks", () => accountHookCalls(), ["create"]],
		]);

		yield* signIn();

		yield* outcomes([
			["returning account credentials", () => storedProviderAccounts(), credentials],
			["returning account hooks", () => accountHookCalls(), ["create", "update"]],
		]);
	},
);
