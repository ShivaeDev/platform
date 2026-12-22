import { Effect, Equal, FileSystem, Option, Path, Schema } from "effect";
import { byText } from "#byText.ts";
import { readIfPresent, writeAtomically } from "#files.ts";
import { digestsOf, lockfileOf, textsOf } from "#inputs.ts";
import { generatedFolder, mayDecide } from "#project.ts";

const Paths = Schema.Array(Schema.String);

const Run = Schema.Struct({
	digests: Schema.ReadonlyMap(Schema.String, Schema.String),
	folders: Schema.ReadonlyMap(Schema.String, Paths),
	lists: Schema.Array(Schema.Struct({ content: Schema.String, output: Schema.String })),
	modules: Schema.Array(Schema.Struct({ content: Schema.String, inputs: Paths, module: Schema.String, output: Schema.String })),
	shared: Paths,
	sources: Paths,
});

export type Run = typeof Run.Type;

const RunRecord = Schema.fromJsonString(Schema.toCodecJson(Schema.Struct({ generator: Schema.String, run: Run })));

const decodeRecord = Schema.decodeUnknownOption(RunRecord);

const encodeRecord = Schema.encodeEffect(RunRecord);

const recordPath = Effect.fn("Build.recordPath")(function* (root: string) {
	const path = yield* Path.Path;
	return path.join(root, "node_modules", ".cache", "@shivaedev", "build", "run.json");
});

function placed(run: Run, place: (file: string) => string): Run {
	return {
		digests: new Map([...run.digests].map(([file, digest]) => [place(file), digest])),
		folders: new Map([...run.folders].map(([folder, names]) => [place(folder), names])),
		lists: run.lists.map((list) => ({ ...list, output: place(list.output) })),
		modules: run.modules.map(({ content, inputs, module, output }) => ({
			content,
			inputs: inputs.map(place),
			module: place(module),
			output: place(output),
		})),
		shared: run.shared.map(place),
		sources: run.sources.map(place),
	};
}

// The last run of this very generator that refused nothing; an unreadable record is none.
export const lastRun = Effect.fn("Build.lastRun")(function* (root: string, generator: string) {
	const path = yield* Path.Path;
	const record = Option.flatMap(yield* readIfPresent(yield* recordPath(root)), (text) => decodeRecord(text));
	return Option.filter(record, (found) => found.generator === generator).pipe(Option.map(({ run }) => placed(run, (file) => path.join(root, file))));
});

export const recordRun = Effect.fn("Build.recordRun")(function* (root: string, generator: string, run: Run) {
	const path = yield* Path.Path;
	const record = { generator, run: placed(run, (file) => path.relative(root, file)) };
	yield* writeAtomically(yield* recordPath(root), yield* encodeRecord(record));
});

// The generated folder is the generator's own, so of the names in it only a declaration file's counts.
export const countedNames = Effect.fn("Build.countedNames")(function* (root: string, folders: ReadonlyMap<string, readonly string[]>) {
	const path = yield* Path.Path;
	const generated = yield* generatedFolder(root);
	return new Map(
		[...folders].map(([folder, names]) => [
			folder,
			names
				.filter((name) => {
					const file = path.join(folder, name);
					return file.startsWith(generated) ? name.endsWith(".d.ts") : `${file}${path.sep}` !== generated;
				})
				.toSorted(byText),
		]),
	);
});

const namesNow = Effect.fn("Build.namesNow")(function* (root: string, folders: Iterable<string>) {
	const fs = yield* FileSystem.FileSystem;
	const names = yield* Effect.forEach(
		[...folders],
		(folder) =>
			fs.readDirectory(folder).pipe(
				Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed<string[]>([])),
				Effect.map((found) => [folder, found] as const),
			),
		{ concurrency: 16 },
	);
	return yield* countedNames(root, new Map(names));
});

export const isCurrent = Effect.fn("Build.isCurrent")(function* (root: string, run: Run) {
	const path = yield* Path.Path;
	if (!Equal.equals(yield* namesNow(root, run.folders.keys()), run.folders)) {
		return false;
	}
	const always = new Set([...run.digests.keys(), ...(yield* lockfileOf(root))]);
	const texts = yield* textsOf([...new Set([...always, ...run.sources])]);
	const deciding = [...texts].filter(([file, text]) => always.has(file) || mayDecide(path.relative(root, file), text));
	return Equal.equals(yield* digestsOf(deciding), run.digests);
});
