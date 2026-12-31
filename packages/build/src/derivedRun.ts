import { Effect, Equal, Option, Path } from "effect";
import { clientFiles } from "#clientFiles.ts";
import { Compiler } from "#compiler/service.ts";
import { generatedModules, moduleFiles } from "#generatedModules.ts";
import { digestsOf, lockfileOf, textsOf } from "#inputs.ts";
import { countedNames, type Run } from "#lastRun.ts";
import { moduleLists } from "#moduleList.ts";
import { mayDecide, openProject } from "#project.ts";

export interface Derivation {
	readonly awaitsFile: boolean;
	// A refused module is defined too, so its generated file stays.
	readonly defined: readonly string[];
	readonly refusals: readonly string[];
	readonly run: Run;
}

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
	});
	const listed = yield* moduleLists(project, trees);
	const forClient = yield* clientFiles(project, trees, placed);
	const lists = { ...listed, refusals: [...listed.refusals, ...forClient.refusals], written: [...listed.written, ...forClient.written] };
	const listInputs = yield* digestsOf(yield* textsOf(lists.manifests));
	const decided = new Set([
		...shared,
		...candidates.map(({ file }) => file),
		...[...generated.modules, ...generated.refused].flatMap(({ inputs }) => inputs),
		...listInputs.keys(),
	]);
	const derivation: Derivation = {
		awaitsFile: generated.refused.some(({ awaitsFile }) => awaitsFile),
		defined: placed.map(({ module }) => module),
		refusals: [
			...new Set([
				...misplaced.map(
					(module) =>
						`${module}: defines a module outside src; move it under src, since its generated file goes to src/generated/<its path under src>`,
				),
				...generated.refused.flatMap(({ refusals }) => refusals),
				...lists.refusals,
			]),
		],
		run: {
			digests: new Map([...listInputs, ...generated.digests].filter(([file]) => decided.has(file))),
			folders,
			lists: lists.written,
			modules: generated.modules,
			shared,
			sources: project.sources,
		},
	};
	return derivation;
});
