import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { existingGrants, oauthGrants } from "#test/better-auth/oauthGrants.ts";

const DESKTOP = { clientId: "desktop", connectedAt: "2026-11-04T12:00:00.000Z", name: "Claude", scopes: ["mcp"] };
const PHONE = { clientId: "phone", connectedAt: "2026-11-04T11:00:00.000Z", name: null, scopes: ["mcp"] };

oauthGrants.it(
	"alice sees her clients by name with the newest connection first, and revoking her desktop takes its grant and its tokens but not her phone's or bob's",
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
