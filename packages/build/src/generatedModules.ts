import { Array as Arr, Effect, Option, Path } from "effect";
import { compileErrors } from "#compileErrors.ts";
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
	readonly awaitsFile: boolean;
	readonly content: Option.Option<string>;
	readonly inputs: readonly string[];
	readonly refusals: readonly string[];
	readonly unchanged: boolean;
}

export interface Before {
	readonly digests: ReadonlyMap<string, string>;
	readonly last: Option.Option<Run>;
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

function writtenBefore(file: ModuleFile, { digests, last }: Before): Option.Option<GeneratedModule> {
	return Option.flatMap(last, (run) =>
		Arr.findFirst(
			run.modules,
			({ inputs, module }) => module === file.module && inputs.every((input) => digests.get(input) === run.digests.get(input)),
		),
	).pipe(Option.map(({ content, inputs }) => ({ ...file, awaitsFile: false, content: Option.some(content), inputs, refusals: [], unchanged: true })));
}

const LISTS = ["generated/client/adminScreens.ts", "generated/client/modules.ts", "generated/server/modules.ts"];

function ignoringGeneratedFiles(files: ModuleProgram["files"], own: readonly string[]): ModuleProgram["files"] {
	return new Map(
		[...files].map(([file, held]) => [
			file,
			{ ...held, unresolved: held.unresolved.filter((specifier) => !own.some((name) => specifier.endsWith(name))) },
		]),
	);
}

const derivedModule = Effect.fn("Build.derivedModule")(function* (project: Project, opened: ModuleProgram, file: ModuleFile) {
	const reached = reachedFiles(opened, file.module, project.generated);
	const own = reached.filter((each) => opened.files.has(each));
	const inputs = [...own, ...(yield* manifestsOf(own))];
	const missing = own.flatMap((each) =>
		(opened.files.get(each)?.unresolved ?? []).map(
			(specifier) => `${each}: imports from "${specifier}", which resolves to nothing; write that file or correct the import`,
		),
	);
	if (missing.length > 0) {
		const waiting: GeneratedModule = { ...file, awaitsFile: true, content: Option.none(), inputs, refusals: missing, unchanged: false };
		return waiting;
	}
	const facts = yield* Effect.sync(() => moduleFacts(opened, file.module, reached));
	const { planned, refusals } = yield* plan({ output: file.output, root: project.root }, facts);
	const refused = refusals.length > 0;
	const module: GeneratedModule = {
		...file,
		awaitsFile: false,
		content: refused ? Option.none() : Option.some(emit(planned)),
		inputs,
		refusals: refused
			? [
					...refusals,
					...compileErrors(
						opened,
						reached.filter((each) => each !== file.module),
					),
				]
			: refusals,
		unchanged: false,
	};
	return module;
});

// An import names its file with its ending and a run that misses one is never recorded, so a new file changes no recorded
// module: one whose inputs are as they were keeps what the last run wrote, and only the others are derived.
export const generatedModules = Effect.fn("Build.generatedModules")(function* (project: Project, files: readonly ModuleFile[], before: Before) {
	const written = new Map(
		files.flatMap((file) => Option.toArray(Option.map(writtenBefore(file, before), (module) => [file.module, module] as const))),
	);
	if (written.size === files.length) {
		return { digests: before.digests, modules: [...written.values()] };
	}
	const compiler = yield* Compiler;
	const program = yield* compiler.moduleProgram(
		project.config,
		files.map(({ module }) => module),
	);
	const path = yield* Path.Path;
	const own = files.map(({ output }) => path.relative(project.root, output).slice("src/".length));
	const opened = { ...program, files: ignoringGeneratedFiles(program.files, [...own, ...LISTS]) };
	const modules = yield* Effect.forEach(files, (file) => {
		const known = written.get(file.module);
		return known === undefined ? derivedModule(project, opened, file) : Effect.succeed(known);
	});
	const manifests = yield* textsOf([...new Set(modules.flatMap(({ inputs }) => inputs.filter((input) => !opened.files.has(input))))]);
	const digests = yield* digestsOf([...[...opened.files].map(([file, { text }]) => [file, text] as const), ...manifests]);
	// A file read before the program was built keeps the digest of what it held then, so a save in between leads to another run.
	return { digests: new Map([...digests, ...before.digests]), modules };
});
