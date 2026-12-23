import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { diaryAndBoard, noteBothPrivateAndPublic } from "#test/app-host/fieldScope.ts";
import { deeplyNested, publicFailures } from "#test/app-host/publicFailures.ts";
import { refusesOrders } from "#test/app-host/refusesOrders.ts";
import { crashingMiddleware, schemaDiagnostics, unfitAnswer } from "#test/app-host/schemaDiagnostics.ts";
import { host, startupFails } from "#test/app-host/story.ts";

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
	"an answer that does not fit its schema is logged once with its call and the field, and the values of its unmarked private fields reach no log, error report, trace or client",
	[collector(), unfitAnswer],
	function* ({ answerMentions, callRpc, close, diagnosticLog, exportMentions, logMentions, reportMentions, rpcLogs }) {
		yield* callRpc("exportLink", null);

		yield* close();

		const reason = 'Failed to encode response for RPC "exportLink": Expected a valid Date\n  at ["value"]["expiresAt"]';
		yield* outcomes([
			["log", () => rpcLogs("exportLink"), [{ level: "Error", message: "RPC defect" }]],
			["log's request", () => diagnosticLog("RPC defect"), { requestId: expect.any(String), "rpc.method": "exportLink" }],
			["what the log says", () => logMentions("Expected a valid Date", "expiresAt", "hidden-"), ["Expected a valid Date", "expiresAt"]],
			["error report", () => reportMentions(reason, "hidden-"), [reason]],
			["trace", () => exportMentions('RPC "exportLink"', "hidden-"), ['RPC "exportLink"']],
			["client", () => answerMentions("Failed to encode response", "hidden-"), ["Failed to encode response"]],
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

host.it(
	"a diary's private note is masked in its answer, log and span, while the board's public note stays readable in the same batch of calls",
	[collector(), diaryAndBoard],
	function* ({ callRpcs, close, diagnosticLog, spanAttributes, wireAnswers }) {
		yield* callRpcs([
			{ id: "diary", payload: null, tag: "saveDiary" },
			{ id: "board", payload: null, tag: "postToBoard" },
		]);

		yield* close();

		const hidden = expect.objectContaining({ note: "<redacted>" });
		const shown = expect.objectContaining({ note: "lunch at noon" });
		yield* outcomes([
			[
				"answers",
				() => wireAnswers(),
				{ board: { failed: { _tag: "Refused", note: "lunch at noon" } }, diary: { failed: { _tag: "Refused", note: "<redacted>" } } },
			],
			["diary's log", () => diagnosticLog("diary refused"), hidden],
			["diary's span", () => spanAttributes("saveDiary"), [hidden]],
			["board's log", () => diagnosticLog("board refused"), shown],
			["board's span", () => spanAttributes("postToBoard"), [shown]],
		]);
	},
);

host.it(
	"a host refuses to start when one call's note is private in its answer and public in its refusal, and names both schemas",
	[noteBothPrivateAndPublic, startupFails],
	function* ({ startupFailureMessage }) {
		expect(yield* startupFailureMessage()).toContain(
			'Sensitive field "note" in schema readDiary.success.note conflicts with public field in schema readDiary.error.note',
		);
	},
);

host.it(
	"a failure with a long list, many fields, deep nesting and long text reaches the native client whole",
	[publicFailures],
	function* ({ publicFailure }) {
		const failure = {
			items: Array.from({ length: 500 }, (_, index) => index),
			nested: deeplyNested(20),
			note: "public detail ".repeat(300),
			wide: Object.fromEntries(Array.from({ length: 500 }, (_, index) => [`field${index}`, `public value ${index}`])),
		};

		expect(yield* publicFailure(failure)).toStrictEqual(failure);
	},
);

host.it(
	"a refused RPC's payload is masked whole on every exported span and in its failure log, which still names the method",
	[collector(), refusesOrders],
	function* ({ callRpc, close, exportMentions, logMentions }) {
		yield* callRpc("saveOrder", { comment: "leave it by the side door" });

		yield* close();

		yield* outcomes([
			["failure exported", () => exportMentions("RPC failure", "saveOrder"), ["RPC failure", "saveOrder"]],
			["leaked payload", () => exportMentions("leave it by the side door"), []],
			["logged payload", () => logMentions("leave it by the side door"), []],
		]);
	},
);
