import { Effect, FileSystem, Option, Path } from "effect";
import { byText } from "#byText.ts";
import { type DerivedRun, derivedRun, repeatedRun } from "#derivedRun.ts";
import { generatorFingerprint } from "#inputs.ts";
import { isCurrent, lastRun, recordRun } from "#lastRun.ts";
import { GenerateFailed, type GenerateReport, type ListOutcome, type ModuleOutcome, problemOf } from "#report.ts";
import { settle } from "#settle.ts";
import { settleOrphans } from "#settleOrphans.ts";

export interface GenerateOptions {
	// Writes nothing and fails when a generated file is missing or differs from what generate would write.
	readonly check: boolean;
}

const settled = Effect.fn("Build.settled")(function* (check: boolean, content: Option.Option<string>, output: string) {
	return Option.isNone(content) ? "refused" : yield* settle(check, output, content.value);
});

const remember = Effect.fn("Build.remember")(function* (root: string, generator: string, run: DerivedRun) {
	const { digests, folders, shared, sources } = run;
	const modules = run.modules.flatMap(({ content, inputs, module, output }) =>
		Option.toArray(Option.map(content, (text) => ({ content: text, inputs, module, output }))),
	);
	const lists = run.lists.flatMap(({ content, output }) => Option.toArray(Option.map(content, (text) => ({ content: text, output }))));
	yield* recordRun(root, generator, { digests, folders, lists, modules, shared, sources });
});

export const generate = Effect.fn("Build.generate")(function* (directory: string, { check }: GenerateOptions) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* fs.realPath(directory);
	const generator = yield* generatorFingerprint();
	const last = yield* lastRun(root, generator);
	const current = Option.isSome(last) && (yield* isCurrent(root, last.value));
	const run = current ? repeatedRun(last.value) : yield* derivedRun(root, last);
	const modules = yield* Effect.forEach(run.modules, ({ content, module, output, unchanged }) =>
		Effect.map(
			settled(check, content, output),
			(status): ModuleOutcome => ({
				module: path.relative(root, module),
				output: path.relative(root, output),
				status: status === "current" && unchanged ? "unchanged" : status,
			}),
		),
	);
	const orphans = yield* settleOrphans(root, new Set([...run.misplaced, ...run.modules.map(({ module }) => module)]), check);
	const lists = yield* Effect.forEach(run.lists, ({ content, output }) =>
		Effect.map(settled(check, content, output), (status): ListOutcome => ({ output: path.relative(root, output), status })),
	);
	const report: GenerateReport = {
		awaitsFile: run.modules.some(({ awaitsFile }) => awaitsFile),
		inputs: [...run.digests.keys()].sort(byText),
		lists,
		modules: [...modules, ...orphans],
	};
	const refusals = [
		...run.misplaced.map(
			(module) => `${module}: defines a module outside src; move it under src, since its generated file goes to src/generated/<its path under src>`,
		),
		...run.modules.flatMap((module) => module.refusals),
		...run.lists.flatMap((list) => list.refusals),
	];
	if (refusals.length === 0 && !(check || current || report.awaitsFile)) {
		yield* remember(root, generator, run);
	}
	const lines = [...report.modules, ...lists].flatMap((outcome) => problemOf(outcome) ?? []);
	if (refusals.length > 0 || lines.length > 0) {
		const problems = [...refusals, ...lines].map((problem) => problem.replaceAll(`${root}${path.sep}`, ""));
		return yield* new GenerateFailed({ problems, report });
	}
	return report;
});
