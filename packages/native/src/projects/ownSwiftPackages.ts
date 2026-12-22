import { Effect, FileSystem, Option, Path } from "effect";
import type { Installed } from "#installed.ts";

// `cap sync ios` points the Package.swift of every plugin at the Capacitor of this app. pnpm links such a file to its store, where the write
// would reach every other project of the computer, so the app gets a copy of its own first.
export const ownSwiftPackages = Effect.fn("Native.ownSwiftPackages")(function* (plugins: readonly Installed[]) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	for (const { folder } of plugins) {
		const file = path.join(folder, "Package.swift");
		if (!(yield* fs.exists(file)) || Option.getOrElse((yield* fs.stat(file)).nlink, () => 1n) === 1n) {
			continue;
		}
		const content = yield* fs.readFile(file);
		yield* fs.remove(file);
		yield* fs.writeFile(file, content);
	}
});
