import { expect } from "vitest";
import { recordedLogs } from "#test/recordedLogs.ts";

recordedLogs.it("records a debug line with its level, message and annotations", [], function* ({ logs, recorded }) {
	yield* logs("cache warmed", ["cache", "users"]);

	expect(yield* recorded()).toStrictEqual([
		{
			annotations: { cache: "users" },
			failures: [],
			level: "Debug",
			logSpans: [],
			message: "cache warmed",
			spanId: undefined,
			traceId: undefined,
		},
	]);
});

recordedLogs.it("records the failure a line carries", [], function* ({ failureLogged, recorded }) {
	yield* failureLogged("delivery failed", "mailbox full");

	expect(yield* recorded()).toMatchObject([{ failures: ["mailbox full"], level: "Error", message: "delivery failed" }]);
});

recordedLogs.it("records the trace id and span id of the span a line was written in", [], function* ({ logsInsideSpan, recorded, spans }) {
	yield* logsInsideSpan("request handled", "handle request");

	const [span] = yield* spans();
	expect(yield* recorded()).toMatchObject([{ message: "request handled", spanId: span?.spanId, traceId: span?.traceId }]);
	expect(typeof span?.spanId).toBe("string");
});

recordedLogs.it("records the labels of the log spans a line was written in", [], function* ({ logsInsideLogSpan, recorded }) {
	yield* logsInsideLogSpan("rpc answered", "rpc.duration");

	expect(yield* recorded()).toMatchObject([{ logSpans: ["rpc.duration"], message: "rpc answered" }]);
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

recordedLogs.it("a wait for a line ends with the line when it is logged later", [], function* ({ logs, waitedLine, waitsForLine }) {
	yield* waitsForLine("worker ready");
	yield* logs("worker starting");
	yield* logs("worker ready");

	expect(yield* waitedLine()).toBe("worker ready");
});

recordedLogs.it("a wait for a line already recorded ends with that line", [], function* ({ logs, waitedLine, waitsForLine }) {
	yield* logs("worker ready");
	yield* waitsForLine("worker ready");

	expect(yield* waitedLine()).toBe("worker ready");
});

recordedLogs.it("a wait for a line fails when the recorder's scope closes first", [], function* ({ recorderScopeCloses, waitedLine, waitsForLine }) {
	yield* waitsForLine("worker ready");
	yield* recorderScopeCloses();

	expect(yield* waitedLine()).toBe('the wait failed: Signal "worker ready logged" never arrived: the stream ended.');
});

recordedLogs.it("a wait for a line that is never logged fails at its live-time deadline", [], function* ({ logs, waitedLine, waitsForLine }) {
	yield* waitsForLine("worker ready", "50 millis");
	yield* logs("worker starting");

	expect(yield* waitedLine()).toBe('the wait failed: Signal "worker ready logged" never arrived: the live-time deadline expired.');
});
