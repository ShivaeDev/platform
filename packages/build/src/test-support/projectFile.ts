import { Effect, FileSystem, Path, type Result } from "effect";
import { writeAtomically } from "#files.ts";
import type { GenerateOutcome } from "#test/generateRun.ts";
import type { HeldRun } from "#test/heldRuns.ts";
import type { DevServer } from "#test/viteRuns.ts";

export interface ProjectEngine {
	devServer: Result.Result<DevServer, string>;
	readonly held: Map<string, HeldRun<GenerateOutcome>>;
	lastEdited: string;
	readonly lists: Map<string, string>;
	root: string;
	viteRoot: string;
}

export const fileText = Effect.fn("BuildStory.fileText")(function* (engine: ProjectEngine, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const full = path.join(engine.root, file);
	return (yield* fs.exists(full)) ? yield* fs.readFileString(full) : "missing";
});

export const saveFile = Effect.fn("BuildStory.saveFile")(function* (engine: ProjectEngine, file: string, text: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const full = path.join(engine.root, file);
	engine.lastEdited = full;
	yield* fs.makeDirectory(path.dirname(full), { recursive: true });
	yield* writeAtomically(full, text);
});

export const removeFile = Effect.fn("BuildStory.removeFile")(function* (engine: ProjectEngine, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	yield* fs.remove(path.join(engine.root, file), { recursive: true });
});

export const replaceInFile = Effect.fn("BuildStory.replaceInFile")(function* (engine: ProjectEngine, file: string, from: string, to: string) {
	const text = yield* fileText(engine, file);
	if (!text.includes(from)) {
		return yield* Effect.die(new Error(`${file} does not contain ${from}`));
	}
	yield* saveFile(engine, file, text.replace(from, to));
});
