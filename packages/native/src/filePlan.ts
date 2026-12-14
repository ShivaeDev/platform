import { Effect, FileSystem, Option, Path } from "effect";
import { linkTarget, readIfPresent } from "#files.ts";
import { SyncFailed } from "#SyncFailed.ts";

export interface FilePlan {
	readonly folder: string;
	readonly removed: readonly string[];
	readonly written: ReadonlyMap<string, Uint8Array>;
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
	return left.length === right.length && left.every((byte, index) => byte === right[index]);
}

// Refuses a link at any of the paths or at a folder above one, because writing or deleting there would reach what it points to.
export const refuseLinks = Effect.fn("Native.refuseLinks")(function* (root: string, files: readonly string[]) {
	const path = yield* Path.Path;
	const places = new Set(files.map((file) => path.normalize(file)));
	for (const place of places) {
		if (path.dirname(place) !== ".") {
			places.add(path.dirname(place));
		}
		if (Option.isSome(yield* linkTarget(path.join(root, place)))) {
			return yield* new SyncFailed({
				message: `${place} is a link, and shivaedev-native sync writes only into what it made itself, so nothing was written. Delete the link`,
			});
		}
	}
});

// Finds each file whose content differs and each earlier file that is no longer wanted, so an unchanged file keeps its
// modification time and Gradle and Xcode build only what changed.
export const planFiles = Effect.fn("Native.planFiles")(function* (
	root: string,
	folder: string,
	files: ReadonlyMap<string, Uint8Array>,
	earlier: readonly string[],
) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	yield* refuseLinks(
		root,
		[...files.keys(), ...earlier].map((file) => path.join(folder, file)),
	);
	const written = yield* Effect.filter([...files], ([file, content]) =>
		Effect.map(readIfPresent(path.join(root, folder, file)), (present) => Option.isNone(present) || !sameBytes(present.value, content)),
	);
	const removed = yield* Effect.filter(
		earlier.filter((file) => !files.has(file)),
		(file) => fs.exists(path.join(root, folder, file)),
	);
	return { folder: path.join(root, folder), removed, written: new Map(written) } satisfies FilePlan;
});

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

export const applyPlan = Effect.fn("Native.applyPlan")(function* ({ folder, removed, written }: FilePlan) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	for (const [file, content] of written) {
		yield* fs.makeDirectory(path.dirname(path.join(folder, file)), { recursive: true });
		yield* fs.writeFile(path.join(folder, file), content);
	}
	for (const file of removed) {
		yield* fs.remove(path.join(folder, file));
		yield* removeEmptyFolders(folder, file);
	}
	return removed.length + written.size;
});
