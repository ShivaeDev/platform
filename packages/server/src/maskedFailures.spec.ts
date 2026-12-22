import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { maskedFailures, wordedHandlers } from "#test/app-host/maskedFailures.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"a declared failure with sensitive fields reaches the native client as its own class, each field masked with a value its schema accepts",
	[maskedFailures],
	function* ({ answerMentions, callRpc, receiveMaskedFailure }) {
		yield* callRpc("maskedFailure", null);

		yield* outcomes([
			[
				"decoded by the native client",
				() => receiveMaskedFailure(),
				{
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
			],
			["leaked on the wire", () => answerMentions("987654321", "456789", "987123", "private item", "private city"), []],
		]);
	},
);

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
