import { Effect, FileSystem, Option, Path } from "effect";
import { generatedFrom } from "#emit.ts";
import { readIfPresent } from "#files.ts";
import { generatedFolder } from "#project.ts";
import type { FileOutcome } from "#report.ts";

// Decided by the module the header names, never by comparing paths: on a case-insensitive file system a folder renamed by
// case alone lists the module's own file under its old spelling. Another run may remove an orphan first.
export const settleOrphans = Effect.fn("Build.settleOrphans")(function* (root: string, modules: ReadonlySet<string>, check: boolean) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const generated = yield* generatedFolder(root);
	const settled = yield* Effect.forEach(
		yield* fs.glob("**/*.ts", { root: generated }),
		Effect.fnUntraced(function* (name) {
			const file = path.join(generated, name);
			const source = Option.flatMap(yield* readIfPresent(file), generatedFrom);
			if (Option.isNone(source) || modules.has(path.join(root, source.value))) {
				return [];
			}
			if (!check) {
				yield* fs.remove(file, { force: true });
			}
			const outcome: FileOutcome = { module: source.value, output: path.relative(root, file), status: check ? "orphaned" : "removed" };
			return [outcome];
		}),
	);
	return settled.flat();
});
