import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ownerStory, shellOrigins } from "#test/local-owner/story.ts";

const SHELL = "capacitor://localhost";
const FORBIDDEN = "forbidden: Local same-origin requests only";
const UNAUTHORIZED = "failed with unauthorized";
const OWNER = { actor: "local-owner", role: "owner" };
const READER = { actor: "local-owner", role: "reader" };

ownerStory.it(
	"the launching client acts as the owner over HTTP and the socket, and its commands are audited in the owner's name",
	[],
	function* ({ audit, manage, profile }) {
		yield* outcomes([
			["profile", () => profile("owner"), OWNER],
			["command over HTTP", () => manage("owner"), "local-owner"],
			["command over the socket", () => manage("owner", true), "local-owner"],
			["audited person", audit, ["local-owner", "local-owner"]],
		]);
	},
);

ownerStory.it("a caller on this machine without the owner's credential is refused", [], function* ({ profile }) {
	yield* outcomes([
		["no credential", () => profile("missing"), UNAUTHORIZED],
		["an invented credential", () => profile("invalid"), UNAUTHORIZED],
	]);
});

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
	function* ({ openLiveQuery, profile, revalidationIntervalPasses, revoke, subscriptionClosed, subscriptionUpdate }) {
		yield* openLiveQuery();
		expect(yield* subscriptionUpdate()).toBe("Result");

		yield* revoke();
		yield* revalidationIntervalPasses();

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
		]);
		for (const origin of ["capacitor://other", "https://attacker.example", "null"]) {
			yield* outcomes([
				["another origin over HTTP", () => profileFrom(origin), FORBIDDEN],
				["another origin over the socket", () => socketUpgradeFrom(origin), "refused with HTTP 403"],
			]);
		}
	},
);

ownerStory.it("a local owner that names no phone shell refuses one over HTTP and the socket", [], function* ({ profileFrom, socketUpgradeFrom }) {
	yield* outcomes([
		["HTTP", () => profileFrom(SHELL), FORBIDDEN],
		["socket", () => socketUpgradeFrom(SHELL), "refused with HTTP 403"],
	]);
});

ownerStory.it("a local owner that names a pattern as its phone shell fails at start with a config error", [], function* ({ ownerStartsDeclaring }) {
	expect(yield* ownerStartsDeclaring(["https://*.example"])).toBe("failed with config error");
});
