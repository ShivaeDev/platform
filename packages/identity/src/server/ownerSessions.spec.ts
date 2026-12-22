import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ownerStory, shellOrigins } from "#test/local-owner/story.ts";

const SHELL = "capacitor://localhost";
const FORBIDDEN = "forbidden: Local same-origin requests only";
const UNAUTHORIZED = "failed with unauthorized";
const OWNER = { actor: "local-owner", role: "owner" };
const READER = { actor: "local-owner", role: "reader" };

ownerStory.it(
	"the launching client acts as the owner over HTTP and the socket and is audited by that name, and anyone else on this machine is refused",
	[],
	function* ({ audit, manage, profile, profileFrom, socketUpgradeFrom }) {
		yield* outcomes([
			["no credential", () => profile("missing"), UNAUTHORIZED],
			["an invented credential", () => profile("invalid"), UNAUTHORIZED],
			["a phone shell the owner did not name, over HTTP", () => profileFrom(SHELL), FORBIDDEN],
			["the same shell over the socket", () => socketUpgradeFrom(SHELL), "refused with HTTP 403"],
			["profile", () => profile("owner"), OWNER],
			["command over HTTP", () => manage("owner"), "local-owner"],
			["command over the socket", () => manage("owner", true), "local-owner"],
			["audited person", audit, ["local-owner", "local-owner"]],
		]);
	},
);

ownerStory.it(
	"a machine with the reader's scope reads, and its owner commands are refused over HTTP and the socket before they run",
	[],
	function* ({ audit, manage, profile }) {
		yield* outcomes([
			["profile", () => profile("machine"), READER],
			["command over HTTP", () => manage("machine"), "failed with forbidden"],
			["command over the socket", () => manage("machine", true), "failed with forbidden"],
			["audited commands", audit, []],
		]);
	},
);

ownerStory.it(
	"revoking a machine refuses its next request and closes its open live query, while the owner keeps access",
	[],
	function* ({ openLiveQuery, profile, recheckPasses, revoke, subscriptionClosed, subscriptionUpdate }) {
		yield* openLiveQuery();
		expect(yield* subscriptionUpdate()).toBe("Result");

		yield* revoke();
		yield* recheckPasses();

		yield* outcomes([
			["the machine's next request", () => profile("machine"), UNAUTHORIZED],
			["the machine's live query", () => subscriptionClosed(), { code: 1008, reason: "Authentication required" }],
			["the owner's next request", () => profile("owner"), OWNER],
		]);
	},
);

ownerStory.it("an undeclared machine scope is refused before issuing a credential", [], function* ({ scopeNotDeclared }) {
	expect(yield* scopeNotDeclared()).toBe("failed with schema error");
});

ownerStory.it(
	"a fresh provider preserves machine credentials and replaces its process-local owner credential",
	[],
	function* ({ profile, rebuildHost, revoke }) {
		yield* rebuildHost();
		yield* outcomes([
			["old owner credential", () => profile("previous owner"), UNAUTHORIZED],
			["new owner credential", () => profile("owner"), OWNER],
			["persisted machine credential", () => profile("machine"), READER],
		]);
		yield* revoke();
		expect(yield* profile("machine")).toBe(UNAUTHORIZED);
	},
);

ownerStory.it(
	"the owner's own phone shell gets in over HTTP and the socket, and any other origin is refused at both even with the owner's credential",
	[shellOrigins([SHELL])],
	function* ({ profileFrom, profileOverSocketFrom, socketUpgradeFrom }) {
		yield* outcomes([
			["the shell over HTTP", () => profileFrom(SHELL), "the owner's profile"],
			["the shell over the socket", () => profileOverSocketFrom(SHELL), OWNER],
			["another shell over HTTP", () => profileFrom("capacitor://other"), FORBIDDEN],
			["another shell over the socket", () => socketUpgradeFrom("capacitor://other"), "refused with HTTP 403"],
			["a foreign site over HTTP", () => profileFrom("https://attacker.example"), FORBIDDEN],
			["a foreign site over the socket", () => socketUpgradeFrom("https://attacker.example"), "refused with HTTP 403"],
			["an opaque origin over HTTP", () => profileFrom("null"), FORBIDDEN],
			["an opaque origin over the socket", () => socketUpgradeFrom("null"), "refused with HTTP 403"],
		]);
	},
);

ownerStory.it("a local owner that names a pattern as its phone shell fails at start with a config error", [], function* ({ ownerStartsDeclaring }) {
	expect(yield* ownerStartsDeclaring(["https://*.example"])).toBe("failed with config error");
});
