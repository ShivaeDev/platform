import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { crashingMiddleware, schemaDiagnostics } from "#test/app-host/schemaDiagnostics.ts";
import { host } from "#test/app-host/story.ts";

const payload = {
	customerRef: "hidden-customer",
	sealed: "hidden-sealed",
	sensitiveNote: "hidden-note",
	visible: "ordinary prose stays visible",
};
const masked = { customerRef: "<redacted>", sealed: "<redacted>", sensitiveNote: "<redacted>", visible: payload.visible };

host.it(
	"a refused call's sensitive fields are masked in the client's answer, the log, the error report and the exported trace, which keep its public prose",
	[collector(), schemaDiagnostics],
	function* ({
		answerMentions,
		callRpc,
		close,
		diagnosticLog,
		exportMentions,
		logMentions,
		reportedErrors,
		reportMentions,
		spanAttributes,
		wireAnswers,
	}) {
		yield* callRpc("reject", payload);

		yield* close();

		yield* outcomes([
			["client answer", () => wireAnswers(), { "1": { failed: { _tag: "Rejected", ...masked } } }],
			["log", () => diagnosticLog("diagnostic"), expect.objectContaining(masked)],
			["error report", () => reportedErrors(), [expect.objectContaining(masked)]],
			["span", () => spanAttributes("reject"), [expect.objectContaining(masked)]],
			["leaked into the answer", () => answerMentions("hidden-"), []],
			["leaked into logs", () => logMentions("hidden-"), []],
			["leaked into reports", () => reportMentions("hidden-"), []],
			["leaked into the trace", () => exportMentions("hidden-"), []],
		]);
	},
);

host.it(
	"a crash's sensitive fields and the token in its message are masked in the log, the error report and the exported trace, and none of it reaches the client",
	[collector(), schemaDiagnostics],
	function* ({ answerMentions, callRpc, close, exportMentions, logMentions, reportMentions }) {
		yield* callRpc("crash", payload);

		yield* close();

		const message = "crashed with token=<redacted>";
		yield* outcomes([
			["client answer", () => answerMentions("Failed to encode response", "crashed", "hidden-"), ["Failed to encode response"]],
			["log", () => logMentions(message, "hidden-"), [message]],
			["error report", () => reportMentions(message, "hidden-"), [message]],
			["trace", () => exportMentions(message, "hidden-"), [message]],
		]);
	},
);

host.it(
	"a middleware that crashes on an unreachable database fails only its own call, like a crashing handler, and the log keeps the reason without the database's credentials",
	[crashingMiddleware],
	function* ({ callRpc, logMentions, wireAnswers }) {
		yield* callRpc("guarded", null);

		yield* outcomes([
			["client answer", () => wireAnswers(), { "1": { failed: { _tag: "InternalServerError", message: "Something went wrong. Try again." } } }],
			["log", () => logMentions("Cannot reach postgres://<redacted>@localhost/db", "hidden-"), ["Cannot reach postgres://<redacted>@localhost/db"]],
		]);
	},
);
