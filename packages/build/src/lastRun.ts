import { Effect, Equal, FileSystem, Option, Path, Schema, SchemaGetter } from "effect";
import { byText } from "#byText.ts";
import { readIfPresent, writeAtomically } from "#files.ts";
import { digestsOf, lockfileOf, textsOf } from "#inputs.ts";
import { generatedFolder, mayDecide } from "#project.ts";

// The record names files relative to the project, so a project that moves keeps its last run.
const recordOf = Effect.fn("Build.recordOf")(function* (root: string) {
	const path = yield* Path.Path;
	const File = Schema.String.pipe(
		Schema.decodeTo(Schema.String, {
			decode: SchemaGetter.transform((file) => path.join(root, file)),
			encode: SchemaGetter.transform((file) => path.relative(root, file)),
		}),
	);
	const Files = Schema.Array(File);
	const Run = Schema.Struct({
		digests: Schema.ReadonlyMap(File, Schema.String),
		folders: Schema.ReadonlyMap(File, Schema.Array(Schema.String)),
		lists: Schema.Array(Schema.Struct({ content: Schema.String, output: File })),
		modules: Schema.Array(Schema.Struct({ content: Schema.String, inputs: Files, module: File, output: File })),
		shared: Files,
		sources: Files,
	});
	return {
		file: path.join(root, "node_modules", ".cache", "@shivaedev", "build", "run.json"),
		schema: Schema.fromJsonString(Schema.toCodecJson(Schema.Struct({ generator: Schema.String, run: Run }))),
	};
});

export type Run = Effect.Success<ReturnType<typeof recordOf>>["schema"]["Type"]["run"];

export const lastRun = Effect.fn("Build.lastRun")(function* (root: string, generator: string) {
	const { file, schema } = yield* recordOf(root);
	const record = Option.flatMap(yield* readIfPresent(file), Schema.decodeUnknownOption(schema));
	return Option.map(
		Option.filter(record, (found) => found.generator === generator),
		({ run }) => run,
	);
});

export const recordRun = Effect.fn("Build.recordRun")(function* (root: string, generator: string, run: Run) {
	const { file, schema } = yield* recordOf(root);
	yield* writeAtomically(file, yield* Schema.encodeEffect(schema)({ generator, run }));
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
