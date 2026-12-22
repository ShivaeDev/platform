import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { reportedDiagnostics } from "#test/app-host/diagnostics.ts";
import { maskedFailures } from "#test/app-host/maskedFailures.ts";
import { sharedDiagnostics } from "#test/app-host/sharedDiagnostics.ts";
import { host } from "#test/app-host/story.ts";
import { taxonomyGuards } from "#test/app-host/taxonomyGuards.ts";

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

host.it(
	"a route's connection string, database user and URL are masked alike in its log, its error report and its exported span",
	[collector(), sharedDiagnostics],
	function* ({ request, close, diagnosticSinks }) {
		yield* request("/shared-diagnostics");
		yield* close();

		const masked = {
			"db.connection_string": "<redacted>",
			"db.user": "<redacted>",
			"db.user.name": "<redacted>",
			detail: "connect postgres://<redacted>@localhost/app?custom=<redacted>#<redacted>",
			"url.query": ["code=<redacted>", "state=<redacted>"],
			visible: "public diagnostic",
		};
		expect(yield* diagnosticSinks("database diagnostics")).toStrictEqual({ log: masked, report: masked, span: masked });
	},
);

for (const [kind, expected] of [
	["instance", "class rejection handled"],
	["look-alike", "unrecognized failure: Conflict"],
]) {
	host.it(`the Conflict guard returns ${expected} for a ${kind}`, [taxonomyGuards], function* ({ request }) {
		const response = yield* request(`/guard/${kind}`);

		expect(response.body).toBe(expected);
	});
}

host.it(
	"what the host logs at its start and what a route logs and reports reach the exported trace, with passwords and tokens masked",
	[collector(), reportedDiagnostics],
	function* ({ request, close, exportedSpanStatus, exportMentions }) {
		const diagnostics = [
			"Listening on",
			"server diagnostic token=<redacted>",
			"logged failure password=<redacted>",
			"server failure password=<redacted>",
		];

		yield* request("/reported");
		yield* close();

		yield* outcomes([
			["reported failure status", () => exportedSpanStatus("effect.error"), "error"],
			["diagnostics", () => exportMentions(...diagnostics), diagnostics],
			["secrets", () => exportMentions("hidden-"), []],
		]);
	},
);
