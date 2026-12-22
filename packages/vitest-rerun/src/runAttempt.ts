import { Effect } from "effect";
import { open } from "#adapters/open.ts";
import { readSnapshot, saveSnapshot } from "#adapters/snapshotFile.ts";
import { VitestRerunError } from "#error.ts";
import { writeFlakyTests } from "#flakyTests.ts";
import { failedSelections, mergeAttempt, refusal } from "#mergeAttempt.ts";
import { reportPaths } from "#reportPaths.ts";
import { NOTHING_RAN, snapshotPath } from "#snapshot.ts";
import { summaryLine } from "#summaryLine.ts";

export interface Attempt {
	readonly attempt: number;
	readonly outputDir: string;
	readonly scratch: string;
	readonly vitestArgs: readonly string[];
}

export const runAttempt = Effect.fn("VitestRerun.runAttempt")(function* ({ attempt, outputDir, scratch, vitestArgs }: Attempt) {
	const previous = attempt === 1 ? NOTHING_RAN : yield* readSnapshot(snapshotPath(scratch, attempt - 1));
	const vitest = yield* open(vitestArgs, attempt > 1);
	yield* attempt === 1 ? vitest.start() : vitest.rerun(failedSelections(previous.files));
	const current = vitest.read();
	const refused = refusal(previous, current);
	if (refused !== undefined) {
		return yield* new VitestRerunError({ message: refused });
	}
	const { recoveries, snapshot } = mergeAttempt(previous, current);
	const { flaky, junit } = reportPaths(outputDir);
	yield* vitest.report(snapshot.files, snapshot.coverage, junit);
	if (snapshot.flaky.length > 0) {
		yield* writeFlakyTests(flaky, snapshot.flaky);
	}
	yield* Effect.forEach(recoveries, summaryLine);
	const failed = snapshot.files.some((file) => file.result?.state === "fail");
	if (failed && vitest.errors.length === 0) {
		yield* saveSnapshot(snapshotPath(scratch, attempt), snapshot);
	}
	// Vitest itself set the exit code when it saw an unhandled error.
	return failed;
}, Effect.scoped);
