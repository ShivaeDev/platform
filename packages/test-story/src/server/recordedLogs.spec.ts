import { outcomes } from "#server/outcomes.ts";
import { recordedLogs } from "#test/recordedLogs.ts";

recordedLogs.it(
	"when the recorder closes, a wait for a line that never came fails, and a later line is left out",
	[],
	function* ({ logs, messages, recorderScopeCloses, waitedLine, waitsForLine }) {
		yield* waitsForLine("worker stopped");
		yield* logs("worker ready");
		yield* recorderScopeCloses();
		yield* logs("after the story");

		yield* outcomes([
			["the lines", () => messages(), ["worker ready"]],
			["the wait", () => waitedLine(), 'the wait failed: Signal "worker stopped logged" never arrived: the stream ended.'],
		]);
	},
);
