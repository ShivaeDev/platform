import { Effect, FileSystem, Option, Path, type PlatformError } from "effect";

export const readIfPresent = Effect.fn("Native.readIfPresent")(function* (file: string) {
	const fs = yield* FileSystem.FileSystem;
	return yield* fs.readFile(file).pipe(
		Effect.map(Option.some),
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(Option.none<Uint8Array>())),
	);
});

// Every file below the folder by its path from it, or none when there is no folder. Folders with a skipped name are not entered.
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
			const { type } = yield* fs.stat(path.join(folder, name));
			return type === "Directory" ? (yield* filesUnder(path.join(folder, name), skipped)).map((file) => path.join(name, file)) : [name];
		}),
	);
	return found.flat();
});

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
	return left.length === right.length && left.every((byte, index) => byte === right[index]);
}

const removeEmptyFolders = Effect.fn("Native.removeEmptyFolders")(function* (root: string, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	for (let folder = path.dirname(file); folder !== "."; folder = path.dirname(folder)) {
		if ((yield* fs.readDirectory(path.join(root, folder))).length > 0) {
			return;
		}
		yield* fs.remove(path.join(root, folder));
	}
});

// Writes each file whose content differs and removes each earlier file that is no longer wanted, so an unchanged file keeps its
// modification time and Gradle and Xcode build only what changed.
export const settleFiles = Effect.fn("Native.settleFiles")(function* (
	folder: string,
	files: ReadonlyMap<string, Uint8Array>,
	earlier: readonly string[],
) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	let changes = 0;
	for (const [file, content] of files) {
		const target = path.join(folder, file);
		const present = yield* readIfPresent(target);
		if (!(Option.isNone(present) || !sameBytes(present.value, content))) {
			continue;
		}
		yield* fs.makeDirectory(path.dirname(target), { recursive: true });
		yield* fs.writeFile(target, content);
		changes += 1;
	}
	for (const file of earlier.filter((each) => !files.has(each))) {
		if (!(yield* fs.exists(path.join(folder, file)))) {
			continue;
		}
		yield* fs.remove(path.join(folder, file));
		yield* removeEmptyFolders(folder, file);
		changes += 1;
	}
	return changes;
});
