import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { maskedFailures, wordedHandlers } from "#test/app-host/maskedFailures.ts";
import { host } from "#test/app-host/story.ts";

for (const shape of ["request", "stream"] as const) {
	for (const interrupt of [false, true]) {
		host.it(
			`a masked declared ${shape} failure${interrupt ? " alongside an interruption" : ""} decodes as its declared class with schema-compatible secret-free fields`,
			[maskedFailures],
			function* ({ receiveMaskedFailure, receiveMaskedStream }) {
				const answer = yield* shape === "stream" ? receiveMaskedStream(interrupt) : receiveMaskedFailure(interrupt);

				expect(answer).toStrictEqual({
					cancelled: interrupt,
					rejection: "MaskedRejection",
					value: {
						_tag: "MaskedRejection",
						active: false,
						count: 0,
						encoded: 1,
						items: [],
						message: "Cannot save",
						nil: null,
						positive: 1,
						profile: { age: 0, city: "<redacted>" },
					},
				});
			},
		);
	}
}

host.it("masked declared failure fields carry no secrets on the HTTP wire", [maskedFailures], function* ({ answerMentions, callRpc, wireAnswers }) {
	yield* callRpc("maskedFailure", { interrupt: false });

	yield* outcomes([
		[
			"failure",
			() => wireAnswers(),
			{
				"1": {
					failed: expect.objectContaining({ _tag: "MaskedRejection", count: 0, items: [], positive: 1, profile: { age: 0, city: "<redacted>" } }),
				},
			},
		],
		["leaked into the answer", () => answerMentions("987654321", "456789", "987123", "private item", "private city"), []],
	]);
});

host.it("a masked null root decodes as the declared failure", [maskedFailures], function* ({ receiveMaskedNull }) {
	const answer = yield* receiveMaskedNull();

	expect(answer).toStrictEqual({ cancelled: false, rejection: "masked null" });
});

host.it(
	"a native RPC that cannot carry InternalServerError answers its handler's defect with an encode failure that carries none of the defect's message, and the host reports the defect and the encode failure",
	[maskedFailures],
	function* ({ answerMentions, callRpc, reportedErrors }) {
		yield* callRpc("nativeDefect", null);

		yield* outcomes([
			["leaked into the answer", () => answerMentions("ledger"), []],
			["answered", () => answerMentions("Failed to encode response"), ["Failed to encode response"]],
			[
				"reported",
				() =>
					Effect.map(reportedErrors(), (errors) => errors.map((error) => (error instanceof Error ? error.message : String(error)).split("\n")[0])),
				["The ledger is out of balance", 'Failed to encode response for RPC "nativeDefect": Expected never'],
			],
		]);
	},
);

host.it(
	"an application served without appModules words a lost database connection with the BoundaryWording it provides into its handlers",
	[wordedHandlers("The ledger is offline", "into")],
	function* ({ answerMentions, callRpc }) {
		yield* callRpc("lostConnection", null);

		expect(yield* answerMentions("ServiceUnavailable", "The ledger is offline", "Connection lost", "socket reset")).toStrictEqual([
			"ServiceUnavailable",
			"The ledger is offline",
		]);
	},
);

host.it(
	"an application that merges its BoundaryWording beside its handlers keeps the default wording, because the handlers never read it",
	[wordedHandlers("The ledger is offline", "beside")],
	function* ({ answerMentions, callRpc }) {
		yield* callRpc("lostConnection", null);

		expect(yield* answerMentions("ServiceUnavailable", "The ledger is offline", "The service is unavailable. Try again later.")).toStrictEqual([
			"ServiceUnavailable",
			"The service is unavailable. Try again later.",
		]);
	},
);
