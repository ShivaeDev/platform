import { Array as Arr, Effect, Equal, Option, Path } from "effect";
import type { ModuleProgram } from "#compiler/moduleProgram.ts";
import { Compiler } from "#compiler/service.ts";
import type { SourceTree } from "#compiler/sourceTrees.ts";
import { emit } from "#emit.ts";
import { digestsOf, textsOf } from "#inputs.ts";
import type { Run } from "#lastRun.ts";
import { moduleCalls } from "#moduleCalls.ts";
import { moduleFacts } from "#moduleFacts.ts";
import { manifestsOf } from "#packageScope.ts";
import { plan } from "#plan.ts";
import type { Project } from "#project.ts";
import { reachedFiles } from "#reachedFiles.ts";

interface ModuleFile {
	readonly module: string;
	readonly output: string;
}

export interface GeneratedModule extends ModuleFile {
	readonly content: Option.Option<string>;
	readonly inputs: readonly string[];
	readonly refusals: readonly string[];
	readonly unchanged: boolean;
}

export interface Before {
	readonly digests: ReadonlyMap<string, string>;
	readonly last: Option.Option<Run>;
	readonly sameFolders: boolean;
}

export const moduleFiles = Effect.fn("Build.moduleFiles")(function* ({ generated, root }: Project, trees: readonly SourceTree[]) {
	const path = yield* Path.Path;
	const source = path.join(root, "src");
	const files = trees.filter(({ tree }) => moduleCalls(tree).length > 0).map(({ file }) => ({ module: file, under: path.relative(source, file) }));
	return {
		misplaced: files.filter(({ under }) => under.startsWith("..")).map(({ module }) => module),
		placed: files
			.filter(({ under }) => !under.startsWith(".."))
			.map(({ module, under }): ModuleFile => ({ module, output: path.join(generated, under) })),
	};
});

function writtenBefore(
	file: ModuleFile,
	{ digests, last }: Before,
	hasInputs: (inputs: readonly string[]) => boolean,
): Option.Option<GeneratedModule> {
	return Option.flatMap(last, (run) =>
		Arr.findFirst(
			run.modules,
			({ inputs, module }) => module === file.module && hasInputs(inputs) && inputs.every((input) => digests.get(input) === run.digests.get(input)),
		),
	).pipe(Option.map(({ content, inputs }) => ({ ...file, content: Option.some(content), inputs, refusals: [], unchanged: true })));
}

const derivedModule = Effect.fn("Build.derivedModule")(function* (
	project: Project,
	opened: ModuleProgram,
	file: ModuleFile,
	reached: readonly string[],
	inputs: readonly string[],
) {
	const facts = yield* Effect.sync(() => moduleFacts(opened, file.module, reached));
	const { planned, refusals } = yield* plan({ output: file.output, root: project.root }, facts);
	const module: GeneratedModule = {
		...file,
		content: refusals.length > 0 ? Option.none() : Option.some(emit(planned)),
		inputs,
		refusals,
		unchanged: false,
	};
	return module;
});

// A new file can change what an import resolves to, so only a run that found the same names in every folder trusts the inputs a
// module had; any other reads each module's imports again and derives the modules whose inputs differ.
export const generatedModules = Effect.fn("Build.generatedModules")(function* (project: Project, files: readonly ModuleFile[], before: Before) {
	const settled = before.sameFolders ? files.flatMap((file) => Option.toArray(writtenBefore(file, before, () => true))) : [];
	if (settled.length === files.length) {
		return { digests: before.digests, modules: settled, programBuilt: false };
	}
	const compiler = yield* Compiler;
	const opened = yield* compiler.moduleProgram(
		project.config,
		files.map(({ module }) => module),
	);
	const inputsOf = yield* Effect.forEach(files, (file) =>
		Effect.gen(function* () {
			const reached = reachedFiles(opened, file.module, project.generated);
			const own = reached.filter((each) => opened.files.has(each));
			return { file, inputs: [...own, ...(yield* manifestsOf(own))], reached };
		}),
	);
	const manifests = yield* textsOf([...new Set(inputsOf.flatMap(({ inputs }) => inputs.filter((input) => !opened.files.has(input))))]);
	const digests = yield* digestsOf([...[...opened.files].map(([file, { text }]) => [file, text] as const), ...manifests]);
	const modules = yield* Effect.forEach(inputsOf, ({ file, inputs, reached }) =>
		Option.match(
			writtenBefore(file, { ...before, digests }, (had) => Equal.equals(new Set(had), new Set(inputs))),
			{ onNone: () => derivedModule(project, opened, file, reached, inputs), onSome: Effect.succeed },
		),
	);
	// A file read before the program was built keeps the digest of what it held then, so a save in between leads to another run.
	return { digests: new Map([...digests, ...before.digests]), modules, programBuilt: true };
});
