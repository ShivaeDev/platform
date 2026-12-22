import { Effect, FileSystem } from "effect";
import { requireThat } from "#package-check/io.ts";

export const requireStoriesRan = Effect.fn("Published.requireStoriesRan")(function* (junitReport: string, message: string) {
	const fs = yield* FileSystem.FileSystem;
	const report = yield* fs.readFileString(junitReport);
	yield* requireThat(report.includes("<testcase ") && !report.includes("<skipped"), message);
});
