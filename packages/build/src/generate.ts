import { Effect, FileSystem, Option, Path } from "effect";
import { byText } from "#byText.ts";
import { type Derivation, derivedRun } from "#derivedRun.ts";
import { generatorFingerprint } from "#inputs.ts";
import { isCurrent, lastRun, type Run, recordRun } from "#lastRun.ts";
import { type FileOutcome, GenerateFailed, type GenerateReport, problemOf } from "#report.ts";
import { settle } from "#settle.ts";
import { settleOrphans } from "#settleOrphans.ts";

export interface GenerateOptions {
	// Writes nothing and fails when a generated file is missing or differs from what generate would write.
	readonly check: boolean;
}

function repeated(run: Run): Derivation {
	return { awaitsFile: false, defined: run.modules.map(({ module }) => module), refusals: [], run };
}

export const generate = Effect.fn("Build.generate")(function* (directory: string, { check }: GenerateOptions) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* fs.realPath(directory);
	const generator = yield* generatorFingerprint();
	const last = yield* lastRun(root, generator);
	const current = Option.isSome(last) && (yield* isCurrent(root, last.value));
	const { awaitsFile, defined, refusals, run } = current ? repeated(last.value) : yield* derivedRun(root, last);
	const settled = yield* Effect.forEach([...run.modules, ...run.lists], ({ content, output }) =>
		Effect.map(settle(check, output, content), (status): FileOutcome => ({ output: path.relative(root, output), status })),
	);
	const lists = refusals.length === 0 ? new Set(run.lists.map(({ output }) => output)) : undefined;
	const files = [...settled, ...(yield* settleOrphans(root, { lists, modules: new Set(defined) }, check))];
	const report: GenerateReport = { awaitsFile, files, inputs: [...run.digests.keys()].sort(byText) };
	if (refusals.length === 0 && !(check || current)) {
		yield* recordRun(root, generator, run);
	}
	const problems = [...refusals, ...files.flatMap((outcome) => problemOf(outcome) ?? [])];
	if (problems.length > 0) {
		return yield* new GenerateFailed({ problems: problems.map((problem) => problem.replaceAll(`${root}${path.sep}`, "")), report });
	}
	return report;
});
