import { Effect, FileSystem, Option, Path, type PlatformError } from "effect";

export const readIfPresent = Effect.fn("Native.readIfPresent")(function* (file: string) {
	const fs = yield* FileSystem.FileSystem;
	return yield* fs.readFile(file).pipe(
		Effect.map(Option.some),
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(Option.none<Uint8Array>())),
	);
});

// Where the link at this path points, or none when nothing or no link is there. For no link the system has no reason Effect knows.
export const linkTarget = Effect.fn("Native.linkTarget")(function* (file: string) {
	const fs = yield* FileSystem.FileSystem;
	return yield* fs.readLink(file).pipe(
		Effect.map(Option.some),
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(Option.none<string>())),
		Effect.catchReason("PlatformError", "Unknown", () => Effect.succeed(Option.none<string>())),
	);
});

// Every file below the folder by its path from it, or none when there is no folder. A link is listed and never followed, because
// it may lead out of the folder, nowhere or back into it. Folders with a skipped name are not entered.
export const filesUnder = Effect.fn("Native.filesUnder")(function* (
	folder: string,
	skipped: readonly string[] = [],
): Effect.fn.Return<readonly string[], PlatformError.PlatformError, FileSystem.FileSystem | Path.Path> {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	if (!(yield* fs.exists(folder))) {
		return [];
	}
	const names = (yield* fs.readDirectory(folder)).filter((name) => !skipped.includes(name)).toSorted();
	const found = yield* Effect.forEach(names, (name) =>
		Effect.gen(function* () {
			const entry = path.join(folder, name);
			if (Option.isSome(yield* linkTarget(entry)) || (yield* fs.stat(entry)).type !== "Directory") {
				return [name];
			}
			return (yield* filesUnder(entry, skipped)).map((file) => path.join(name, file));
		}),
	);
	return found.flat();
});
