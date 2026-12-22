import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { recordedLogs } from "#test/recordedLogs.ts";

recordedLogs.it(
	"records a line with its level, annotations, failures and spans",
	[],
	function* ({ failureLogged, logs, logsInsideLogSpan, logsInsideSpan, recorded, spans }) {
		yield* logs("cache warmed", ["cache", "users"]);
		yield* failureLogged("delivery failed", "mailbox full");
		yield* logsInsideSpan("request handled", "handle request");
		yield* logsInsideLogSpan("rpc answered", "rpc.duration");

		const [span] = yield* spans();
		expect(typeof span?.spanId).toBe("string");
		expect(yield* recorded()).toMatchObject([
			{ annotations: { cache: "users" }, failures: [], level: "Debug", logSpans: [], message: "cache warmed", spanId: undefined, traceId: undefined },
			{ failures: ["mailbox full"], level: "Error", message: "delivery failed" },
			{ message: "request handled", spanId: span?.spanId, traceId: span?.traceId },
			{ logSpans: ["rpc.duration"], message: "rpc answered" },
		]);
	},
);

recordedLogs.it(
	"leaves out a line below the minimum level and a line after its scope closes",
	[],
	function* ({ logs, logsDebugAtDefaultLevel, messages, recorderScopeCloses }) {
		yield* logsDebugAtDefaultLevel("cache warmed");
		yield* logs("during the story");
		yield* recorderScopeCloses();
		yield* logs("after the story");

		expect(yield* messages()).toStrictEqual(["during the story"]);
	},
);

recordedLogs.it(
	"a wait for a line ends with a line from before or after it starts, and fails when the recorder closes",
	[],
	function* ({ logs, recorderScopeCloses, waitedLine, waitsForLine }) {
		yield* waitsForLine("worker ready");
		yield* logs("worker starting");
		yield* logs("worker ready");
		yield* waitsForLine("worker ready");
		yield* waitsForLine("worker stopped");
		yield* recorderScopeCloses();

		yield* outcomes([
			["a line after the wait", () => waitedLine(), "worker ready"],
			["a line before the wait", () => waitedLine(), "worker ready"],
			["no line", () => waitedLine(), 'the wait failed: Signal "worker stopped logged" never arrived: the stream ended.'],
		]);
	},
);
