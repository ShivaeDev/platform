import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { existingGrants, HOUR, oauthGrants } from "#test/better-auth/oauthGrants.ts";

const DESKTOP = { clientId: "desktop", scopes: ["mcp"] };
const PHONE = { clientId: "phone", scopes: ["mcp"] };
const UNAVAILABLE = "auth unavailable with cause";

oauthGrants.it(
	"alice sees her clients with their scopes, and revoking her desktop takes its grant and its tokens but not her phone's or bob's",
	[existingGrants],
	function* ({ list, revokeClient, storedTokens, subject }) {
		yield* outcomes([
			["alice's clients", () => list("alice"), [DESKTOP, PHONE]],
			["her desktop", () => subject("alice", "desktop"), "alice"],
			["her tokens", () => storedTokens("alice"), { access: 2, refresh: 2 }],
		]);

		yield* revokeClient("alice", "desktop");

		yield* outcomes([
			["alice's clients", () => list("alice"), [PHONE]],
			["her desktop", () => subject("alice", "desktop"), "refused"],
			["her phone", () => subject("alice", "phone"), "alice"],
			["her tokens", () => storedTokens("alice"), { access: 1, refresh: 1 }],
			["bob's desktop", () => subject("bob", "desktop"), "bob"],
			["bob's tokens", () => storedTokens("bob"), { access: 2, refresh: 2 }],
		]);
	},
);

oauthGrants.it(
	"revoking all her clients leaves alice no grant and no token, and bob keeps his",
	[existingGrants],
	function* ({ list, revokeAllClients, storedTokens, subject }) {
		yield* revokeAllClients("alice");

		yield* outcomes([
			["alice's clients", () => list("alice"), []],
			["her desktop", () => subject("alice", "desktop"), "refused"],
			["her phone", () => subject("alice", "phone"), "refused"],
			["her tokens", () => storedTokens("alice"), { access: 0, refresh: 0 }],
			["bob's desktop", () => subject("bob", "desktop"), "bob"],
			["bob's tokens", () => storedTokens("bob"), { access: 2, refresh: 2 }],
		]);
	},
);

oauthGrants.it(
	"a live grant serves nobody but its owner on its own client, and refuses her too once admission denies her",
	[existingGrants],
	function* ({ deny, subject }) {
		yield* outcomes([
			["bob with his own grant", () => subject("bob", "desktop"), "bob"],
			["alice with bob's grant", () => subject("alice", "desktop", { name: "bob" }), "refused"],
			["her phone with her desktop's grant", () => subject("alice", "phone", { client: "desktop" }), "refused"],
			["alice with her own grant", () => subject("alice", "desktop"), "alice"],
		]);

		yield* deny("alice");

		yield* outcomes([
			["alice, denied", () => subject("alice", "desktop"), "refused"],
			["bob", () => subject("bob", "desktop"), "bob"],
		]);
	},
);

oauthGrants.it(
	"a ban for an hour refuses alice's grant until one millisecond after it ends, and bob's ban for good never ends",
	[existingGrants],
	function* ({ ban, subject, timePasses }) {
		yield* ban("alice", "for an hour");
		yield* ban("bob", "for good");

		yield* outcomes([
			["alice, just banned", () => subject("alice", "desktop"), "refused"],
			["alice, when the hour ends", () => timePasses(HOUR).pipe(Effect.andThen(subject("alice", "desktop"))), "refused"],
			["alice, a millisecond later", () => timePasses(1).pipe(Effect.andThen(subject("alice", "desktop"))), "alice"],
			["bob, a day later", () => timePasses(24 * HOUR).pipe(Effect.andThen(subject("bob", "desktop"))), "refused"],
		]);
	},
);

oauthGrants.it("every call reports that the grant storage is unavailable, with its cause", [existingGrants], function* ({ failures, storageFails }) {
	yield* storageFails();

	yield* outcomes([
		["answers", () => failures(), { "list": UNAVAILABLE, "lookup": UNAVAILABLE, "revoke all": UNAVAILABLE, "revoke client": UNAVAILABLE }],
	]);
});
