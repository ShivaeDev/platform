import { Effect, FileSystem, Option, Path, type PlatformError } from "effect";
import { filesUnder, linkTarget } from "#files.ts";
import { SyncFailed } from "#SyncFailed.ts";

// What Gradle, Xcode and a package manager leave inside a plugin's own folder or the Cordova project, which Capacitor never reads.
export const BUILD_OUTPUT = [".build", ".cxx", ".gradle", ".swiftpm", "build", "node_modules"];

export const filesIn = Effect.fn("Native.filesIn")(function* (folder: string, skipped?: readonly string[]) {
	const path = yield* Path.Path;
	return (yield* filesUnder(folder, skipped)).map((name) => path.join(folder, name));
});

// Capacitor follows the links in a plugin and fails halfway at one it cannot follow to an end, so such a link is refused here.
export const pluginFiles = Effect.fn("Native.pluginFiles")(function* (
	name: string,
	folder: string,
	entered: Set<string>,
): Effect.fn.Return<readonly string[], PlatformError.PlatformError | SyncFailed, FileSystem.FileSystem | Path.Path> {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	entered.add(folder);
	const found = yield* Effect.forEach(yield* filesIn(folder, BUILD_OUTPUT), (file) =>
		Effect.gen(function* () {
			if (Option.isNone(yield* linkTarget(file))) {
				return [file];
			}
			const place = yield* fs.realPath(file).pipe(
				Effect.map(Option.some),
				Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(Option.none<string>())),
				Effect.catchReason("PlatformError", "BadResource", () => Effect.succeed(Option.none<string>())),
			);
			if (Option.isNone(place) || `${file}${path.sep}`.startsWith(`${place.value}${path.sep}`)) {
				return yield* new SyncFailed({
					message: `The plugin ${name} holds the link ${file}, which leads nowhere or back to itself. Capacitor cannot read such a plugin, so nothing was written. Delete the link`,
				});
			}
			if ((yield* fs.stat(place.value)).type !== "Directory") {
				return [place.value];
			}
			return entered.has(place.value) ? [] : yield* pluginFiles(name, place.value, entered);
		}),
	);
	return found.flat();
});
