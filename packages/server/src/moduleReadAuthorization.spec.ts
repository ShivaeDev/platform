import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { readPolicyHost } from "#test/read-policy/host.ts";

readPolicyHost.it(
	"a read denied by its policy without identity middleware fails with query read denied before its handler or any session lookup runs",
	[],
	function* ({ handledReads, plainRead, policyChecks, sessionLookups }) {
		const answer = yield* plainRead();

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "failed with query read denied"],
			["handled reads", () => handledReads(), []],
			["policy checks", () => policyChecks(), ["document private for no viewer"]],
			["session lookups", () => sessionLookups(), []],
		]);
	},
);

for (const boundary of ["account.get", "profile.get", "optional.get"] as const) {
	readPolicyHost.it(
		`through ${boundary}, alice reads her document after its policy checks alice's session exactly once`,
		[],
		function* ({ policyChecks, read, sessionLookups }) {
			const answer = yield* read(boundary, "alice", "alice");

			yield* outcomes([
				["answer", () => Effect.succeed(answer), "Alice's document"],
				["policy checks", () => policyChecks(), ["document alice for alice"]],
				["session lookups", () => sessionLookups(), ["alice"]],
			]);
		},
	);

	readPolicyHost.it(
		`through ${boundary}, bob reading alice's document fails with query read denied after its policy checks bob's session`,
		[],
		function* ({ policyChecks, read }) {
			const answer = yield* read(boundary, "bob", "alice");

			yield* outcomes([
				["answer", () => Effect.succeed(answer), "failed with query read denied"],
				["policy checks", () => policyChecks(), ["document alice for bob"]],
			]);
		},
	);
}

for (const boundary of ["account.get", "profile.get"] as const) {
	readPolicyHost.it(`through ${boundary}, an anonymous viewer is refused before the read policy runs`, [], function* ({ policyChecks, read }) {
		const answer = yield* read(boundary, undefined, "alice");

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "failed with unauthorized"],
			["policy checks", () => policyChecks(), []],
		]);
	});
}

readPolicyHost.it("a public read without a session checks its policy exactly once with no viewer", [], function* ({ policyChecks, publicRead }) {
	const answer = yield* publicRead();

	yield* outcomes([
		["answer", () => Effect.succeed(answer), "Public documents"],
		["policy checks", () => policyChecks(), ["the document list for no viewer"]],
	]);
});

readPolicyHost.it(
	"a public read with alice's session checks its policy exactly once with alice as viewer",
	[],
	function* ({ policyChecks, publicRead }) {
		const answer = yield* publicRead("alice");

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "Public documents"],
			["policy checks", () => policyChecks(), ["the document list for alice"]],
		]);
	},
);

readPolicyHost.it("an anonymous optional-auth read is denied after one policy check with no viewer", [], function* ({ policyChecks, read }) {
	const answer = yield* read("optional.get", undefined, "alice");

	yield* outcomes([
		["answer", () => Effect.succeed(answer), "failed with query read denied"],
		["policy checks", () => policyChecks(), ["document alice for no viewer"]],
	]);
});

readPolicyHost.it(
	"alice's socket subscription retains only her own document after a shared change",
	[],
	function* ({ listen, nextHint, publish, pushed }) {
		yield* listen("alice");

		yield* publish();

		yield* outcomes([
			["completed rerun", () => nextHint("alice"), "unchanged"],
			["alice's pushed document", () => pushed("alice"), "Alice's document"],
		]);
	},
);

readPolicyHost.it("when the read policy denies alice, the next change delivers a denial", [], function* ({ listen, nextHint, publish, revokeRead }) {
	yield* listen("alice");

	yield* revokeRead("alice");
	yield* publish();

	expect(yield* nextHint("alice")).toBe("query read denied");
});

readPolicyHost.it(
	"when alice loses her session, the next change ends her subscription without a hint",
	[],
	function* ({ listen, publish, revokeSession, subscriptionOutcome }) {
		yield* listen("alice");

		yield* revokeSession("alice");
		yield* publish();

		expect(yield* subscriptionOutcome("alice")).toStrictEqual({ ending: "failed with unauthorized", hints: ["result"] });
	},
);
