import { Effect, Equal, Option, Path } from "effect";
import { Compiler } from "#compiler/service.ts";
import { type GeneratedModule, generatedModules, moduleFiles } from "#generatedModules.ts";
import { digestsOf, lockfileOf, textsOf } from "#inputs.ts";
import { countedNames, type Run } from "#lastRun.ts";
import { type ModuleList, moduleLists } from "#moduleList.ts";
import { mayDecide, openProject } from "#project.ts";
import { registrationPartsOf } from "#registrationParts.ts";

export interface DerivedRun extends Omit<Run, "lists" | "modules"> {
	readonly lists: readonly ModuleList[];
	readonly misplaced: readonly string[];
	readonly modules: readonly GeneratedModule[];
	readonly programBuilt: boolean;
}

// A run that asks the compiler. It derives a module only when something it reads changed since the last run.
export const derivedRun = Effect.fn("Build.derivedRun")(function* (root: string, last: Option.Option<Run>) {
	const compiler = yield* Compiler;
	const path = yield* Path.Path;
	const project = yield* openProject(root);
	const shared = [...project.config.chain, ...project.config.declarations, ...(yield* lockfileOf(root))];
	const inputsBefore = Option.toArray(last).flatMap(({ modules }) => modules.flatMap(({ inputs }) => inputs));
	// Read before the compiler reads them, so a save in between leaves a digest that the next run finds changed.
	const texts = yield* textsOf([...new Set([...shared, ...inputsBefore, ...project.sources])]);
	const candidates = project.sources.flatMap((file) => {
		const text = texts.get(file);
		return text !== undefined && mayDecide(path.relative(root, file), text) ? [{ file, text }] : [];
	});
	const read = new Set([...shared, ...inputsBefore, ...candidates.map(({ file }) => file)]);
	const digests = yield* digestsOf([...texts].filter(([file]) => read.has(file)));
	const folders = yield* countedNames(root, project.config.folders);
	const trees = yield* compiler.sourceTrees(candidates);
	const { misplaced, placed } = yield* moduleFiles(project, trees);
	const generated = yield* generatedModules(project, placed, {
		digests,
		last: Option.filter(last, (had) => Equal.equals(had.shared, shared) && shared.every((file) => digests.get(file) === had.digests.get(file))),
		sameFolders: Option.exists(last, (had) => Equal.equals(had.folders, folders)),
	});
	const parts = yield* registrationPartsOf(project);
	const lists = yield* moduleLists(project, parts, trees);
	const listInputs = yield* digestsOf([...parts.texts, ...(yield* textsOf(lists.flatMap(({ manifests }) => manifests)))]);
	const decided = new Set([
		...shared,
		...candidates.map(({ file }) => file),
		...generated.modules.flatMap(({ inputs }) => inputs),
		...listInputs.keys(),
	]);
	const run: DerivedRun = {
		...generated,
		digests: new Map([...listInputs, ...generated.digests].filter(([file]) => decided.has(file))),
		folders,
		lists,
		misplaced,
		shared,
		sources: project.sources,
	};
	return run;
});

export function repeatedRun({ digests, folders, lists, modules, shared, sources }: Run): DerivedRun {
	return {
		digests,
		folders,
		lists: lists.map(({ content, output }) => ({ content: Option.some(content), manifests: [], output, refusals: [] })),
		misplaced: [],
		modules: modules.map((module) => ({ ...module, content: Option.some(module.content), refusals: [], unchanged: true })),
		programBuilt: false,
		shared,
		sources,
	};
}
