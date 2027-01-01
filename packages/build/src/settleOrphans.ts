import { Effect, FileSystem, Option, Path } from "effect";
import { generatedFrom } from "#emit.ts";
import { readIfPresent } from "#files.ts";
import { isList } from "#listHeader.ts";
import { generatedFolder } from "#project.ts";
import type { FileOutcome } from "#report.ts";

// Decided by the module the header names, never by comparing paths: on a case-insensitive file system a folder renamed by
// case alone lists the module's own file under its old spelling. Another run may remove an orphan first.
// `lists` is absent when a refusal kept some list from being written, because then nobody knows which are still needed.
export const settleOrphans = Effect.fn("Build.settleOrphans")(function* (
	root: string,
	{ lists, modules }: { readonly lists: ReadonlySet<string> | undefined; readonly modules: ReadonlySet<string> },
	check: boolean,
) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const generated = yield* generatedFolder(root);
	const settled = yield* Effect.forEach(
		yield* fs.glob("**/*.ts", { root: generated }),
		Effect.fnUntraced(function* (name) {
			const file = path.join(generated, name);
			const text = yield* readIfPresent(file);
			const source = Option.flatMap(text, generatedFrom);
			const isOldList = lists !== undefined && !lists.has(file) && isList(text);
			const isOldModule = Option.exists(source, (module) => !modules.has(path.join(root, module)));
			if (!(isOldList || isOldModule)) {
				return [];
			}
			if (!check) {
				yield* fs.remove(file, { force: true });
			}
			const left = Option.match(source, {
				onNone: () => "an earlier state of the app, which had something to list here",
				onSome: (module) => `${module}, which defines no module any more`,
			});
			const outcome: FileOutcome = { left, output: path.relative(root, file), status: check ? "orphaned" : "removed" };
			return [outcome];
		}),
	);
	return settled.flat();
});
