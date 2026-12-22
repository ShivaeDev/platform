import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { maskedFailures } from "#test/app-host/maskedFailures.ts";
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
	"a defect in a call that cannot carry an internal error tells its caller nothing of it, and is logged once with its password masked and reported",
	[maskedFailures],
	function* ({ answerMentions, callRpc, logMentions, reportedErrors, rpcLogs }) {
		yield* callRpc("nativeDefect", null);

		yield* outcomes([
			["leaked into the answer", () => answerMentions("ledger", "hidden-"), []],
			["answered", () => answerMentions("Failed to encode response"), ["Failed to encode response"]],
			["log", () => rpcLogs("nativeDefect"), [{ level: "Error", message: "RPC defect" }]],
			[
				"what the log says",
				() => logMentions("The ledger is out of balance, password=<redacted>"),
				["The ledger is out of balance, password=<redacted>"],
			],
			["leaked into the log", () => logMentions("hidden-"), []],
			[
				"reported",
				() =>
					Effect.map(reportedErrors(), (errors) => errors.map((error) => (error instanceof Error ? error.message : String(error)).split("\n")[0])),
				["The ledger is out of balance, password=<redacted>", 'Failed to encode response for RPC "nativeDefect": Expected never'],
			],
		]);
	},
);
