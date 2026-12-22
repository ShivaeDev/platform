import { Effect, FileSystem } from "effect";

export const TIMINGS_FOLDER = "TS_API_TIMING_DIR";

// TypeScript writes a file here for each compiler process it ran, when that process is closed.
export const compilerTimings = Effect.fn("BuildStory.compilerTimings")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const folder = yield* fs.makeTempDirectoryScoped({ prefix: "compiler-timings-" });
	return { compilersEnded: Effect.map(fs.readDirectory(folder), (files) => files.length), folder };
});
