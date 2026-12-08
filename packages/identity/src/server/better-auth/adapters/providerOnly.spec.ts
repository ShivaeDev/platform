import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { providerOnly, signedInProviderUser, withoutPreset } from "#test/better-auth/providerOnly.ts";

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
	["/admin/set-role", "POST"],
	["/admin/get-user", "GET"],
	["/admin/create-user", "POST"],
	["/admin/update-user", "POST"],
	["/admin/list-users", "GET"],
	["/admin/list-user-sessions", "POST"],
	["/admin/unban-user", "POST"],
	["/admin/ban-user", "POST"],
	["/admin/impersonate-user", "POST"],
	["/admin/stop-impersonating", "POST"],
	["/admin/revoke-user-session", "POST"],
	["/admin/revoke-user-sessions", "POST"],
	["/admin/remove-user", "POST"],
	["/admin/set-user-password", "POST"],
	["/admin/has-permission", "POST"],
] as const;

for (const [path, method] of closedEndpoints) {
	providerOnly.it(`the provider-only mount refuses ${method} ${path} even for an administrator`, [], function* ({ call }) {
		expect(yield* call(path, method)).toStrictEqual({ body: "Not Found", status: 404 });
	});
}

providerOnly.it("the admin user list stays available when no preset is selected", [withoutPreset], function* ({ listUsers }) {
	expect(yield* listUsers()).toStrictEqual({ names: ["alice"], status: 200 });
});

const credentials = [
	{ accountId: "123", hasAccessToken: false, hasIdToken: false, hasPassword: false, hasRefreshToken: false, providerId: "github" },
];

providerOnly.it(
	"provider-only GitHub sign-in keeps credentials and cache cookies out while running account hooks",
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

providerOnly.it(
	"after the stored session expires, GitHub's signed-in browser has no cached session",
	[signedInProviderUser],
	function* ({ expireSessions, session }) {
		expect(yield* session()).toBe("Alice");

		yield* expireSessions();

		expect(yield* session()).toBe("signed out");
	},
);
