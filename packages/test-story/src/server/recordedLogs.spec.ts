import { expect } from "vitest";
import { recordedLogs } from "#test/recordedLogs.ts";

recordedLogs.it("records a debug line with its level, message and annotations", [], function* ({ logs, recorded }) {
	yield* logs("cache warmed", ["cache", "users"]);

	expect(yield* recorded()).toStrictEqual([
		{ annotations: { cache: "users" }, failures: [], level: "Debug", message: "cache warmed", traceId: undefined },
	]);
});

recordedLogs.it("records the failure a line carries", [], function* ({ failureLogged, recorded }) {
	yield* failureLogged("delivery failed", "mailbox full");

	expect(yield* recorded()).toMatchObject([{ failures: ["mailbox full"], level: "Error", message: "delivery failed" }]);
});

recordedLogs.it("records the trace id of the span a line was written in", [], function* ({ logsInsideSpan, recorded, spanTraceIds }) {
	yield* logsInsideSpan("request handled", "handle request");

	const [traceId] = yield* spanTraceIds();
	expect(yield* recorded()).toMatchObject([{ message: "request handled", traceId }]);
	expect(typeof traceId).toBe("string");
});

recordedLogs.it("lines logged after the recorder's scope closes stay out of its readouts", [], function* ({ logs, messages, recorderScopeCloses }) {
	yield* logs("during the story");
	yield* recorderScopeCloses();
	yield* logs("after the story");

	expect(yield* messages()).toStrictEqual(["during the story"]);
});

recordedLogs.it("keeps Effect's minimum log level, so a debug line needs the kit to lower it", [], function* ({ logsDebugAtDefaultLevel, messages }) {
	yield* logsDebugAtDefaultLevel("cache warmed");

	expect(yield* messages()).toStrictEqual([]);
});
