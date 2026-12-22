import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { appOrMissingOrigin, browserOrigins, greetingsWithoutOrigin, mintedSessions, sessions } from "#test/rpc/sessionStory.ts";

sessions.it(
	"when alice and bob call at the same time, each answer, log and span names its own caller",
	[browserOrigins, mintedSessions("alice", "bob")],
	function* ({ aliceAndBobCallAtOnce, handledLogsByRequest, spansByRequest }) {
		const answers = yield* aliceAndBobCallAtOnce();

		yield* outcomes([
			[
				"answers",
				() => Effect.succeed(answers),
				{ "alice-1": "alice", "alice-2": "alice", "alice-3": "alice", "bob-1": "bob", "bob-2": "bob", "bob-3": "bob" },
			],
			[
				"logs",
				() => handledLogsByRequest(),
				{
					"alice-1": { method: "Whoami", user: "alice" },
					"alice-2": { method: "Whoami", user: "alice" },
					"alice-3": { method: "Whoami", user: "alice" },
					"bob-1": { method: "Whoami", user: "bob" },
					"bob-2": { method: "Whoami", user: "bob" },
					"bob-3": { method: "Whoami", user: "bob" },
				},
			],
			[
				"spans",
				() => spansByRequest(),
				{
					"alice-1": { name: "Whoami", user: "alice" },
					"alice-2": { name: "Whoami", user: "alice" },
					"alice-3": { name: "Whoami", user: "alice" },
					"bob-1": { name: "Whoami", user: "bob" },
					"bob-2": { name: "Whoami", user: "bob" },
					"bob-3": { name: "Whoami", user: "bob" },
				},
			],
		]);
	},
);

sessions.it(
	"a public greeting names bob when he is signed in and greets anyone else, who may not ask who they are",
	[browserOrigins, mintedSessions("bob")],
	function* ({ greeting, whoami }) {
		yield* outcomes([
			["bob's greeting", () => greeting("bob"), "hello bob"],
			["a stranger's greeting", () => greeting(), "hello anonymous"],
			["a stranger's whoami", () => whoami(), "unauthorized"],
		]);
	},
);

sessions.it(
	"once the session provider's database closes, alice is told auth is unavailable even on a public call, and the log names the method that failed",
	[browserOrigins, mintedSessions("alice")],
	function* ({ greeting, providerCloses, providerFailureLogs, rpcFailures, whoami }) {
		expect(yield* whoami("alice")).toBe("alice");

		yield* providerCloses();

		yield* outcomes([
			["whoami", () => whoami("alice"), "auth unavailable"],
			["greeting", () => greeting("alice"), "auth unavailable"],
			["provider failure logs", () => providerFailureLogs(), [{ method: "Whoami" }, { method: "Greeting" }]],
			["RPC failures", () => rpcFailures(), ["AuthUnavailable", "AuthUnavailable"]],
		]);
	},
);

sessions.it(
	"a session provider failure is logged with its message and a redacted cookie",
	[browserOrigins, mintedSessions("alice")],
	function* ({ providerFailureLogged, providerRejects, whoami }) {
		yield* providerRejects();

		yield* whoami("alice");

		expect(yield* providerFailureLogged()).toStrictEqual([
			{ cookie: "<redacted>", logged: "Authentication provider failed", message: "database closed" },
		]);
	},
);

sessions.it(
	"after alice signs out through Better Auth, her retained cookie is unauthorized",
	[browserOrigins, mintedSessions("alice")],
	function* ({ aliceSignsOut, whoami }) {
		expect(yield* whoami("alice")).toBe("alice");

		yield* aliceSignsOut();

		expect(yield* whoami("alice")).toBe("unauthorized");
	},
);

sessions.it(
	"once alice's stored session has expired, her cookie is unauthorized",
	[browserOrigins, mintedSessions("alice")],
	function* ({ aliceSessionExpires, whoami }) {
		expect(yield* whoami("alice")).toBe("alice");

		yield* aliceSessionExpires();

		expect(yield* whoami("alice")).toBe("unauthorized");
	},
);

sessions.it(
	"alice's cookie counts only from an origin the policy lists, and any other caller is refused before the session provider is asked",
	[browserOrigins, mintedSessions("alice")],
	function* ({ greeting, sessionLookups, whoami }) {
		yield* outcomes([
			["another site", () => whoami("alice", { from: "another site" }), "forbidden origin"],
			["an opaque origin", () => whoami("alice", { from: "an opaque origin" }), "forbidden origin"],
			["no origin", () => whoami("alice", { from: "nowhere" }), "forbidden origin"],
			["a public call without an origin", () => greeting("alice", { from: "nowhere" }), "forbidden origin"],
			["session lookups", () => sessionLookups(), 0],
			["the app", () => whoami("alice", { from: "the app" }), "alice"],
			["the Capacitor shell", () => whoami("alice", { from: "the Capacitor shell" }), "alice"],
		]);
	},
);

sessions.it(
	"a policy that allows a missing origin admits alice without one and still refuses an origin it does not list",
	[appOrMissingOrigin, mintedSessions("alice")],
	function* ({ whoami }) {
		yield* outcomes([
			["no origin", () => whoami("alice", { from: "nowhere" }), "alice"],
			["an unlisted origin", () => whoami("alice", { from: "the Capacitor shell" }), "forbidden origin"],
		]);
	},
);

sessions.it(
	"an origin policy that decides by RPC method admits alice's greeting without an origin and refuses her whoami",
	[greetingsWithoutOrigin, mintedSessions("alice")],
	function* ({ greeting, whoami }) {
		yield* outcomes([
			["greeting", () => greeting("alice", { from: "nowhere" }), "hello alice"],
			["whoami", () => whoami("alice", { from: "nowhere" }), "forbidden origin"],
		]);
	},
);
