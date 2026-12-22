import { deserialize, serialize } from "node:v8";
import { Effect, FileSystem } from "effect";
import type { Snapshot } from "#snapshot.ts";

export const saveSnapshot = Effect.fn("VitestRerun.saveSnapshot")(function* (path: string, snapshot: Snapshot) {
	const fs = yield* FileSystem.FileSystem;
	yield* fs.writeFile(path, serialize(snapshot));
});

// The attempt before this one wrote the file with the same Vitest, so its tasks need no schema, which would fail on a state that Vitest adds.
export const readSnapshot = Effect.fn("VitestRerun.readSnapshot")(function* (path: string) {
	const fs = yield* FileSystem.FileSystem;
	const snapshot: Snapshot = deserialize(yield* fs.readFile(path));
	return snapshot;
});
