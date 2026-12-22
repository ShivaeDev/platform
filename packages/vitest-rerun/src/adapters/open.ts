import { relative } from "node:path";
import { Effect } from "effect";
import * as VitestNode from "vitest/node";
import { failWith } from "#error.ts";
import { junitClassname } from "#junitClassname.ts";
import type { AttemptResult } from "#mergeAttempt.ts";
import type { Files } from "#tasks.ts";

function promise<A>(message: string, run: () => Promise<A>) {
	return Effect.tryPromise({ catch: failWith(message), try: run });
}

type UnhandledErrors = NonNullable<Parameters<VitestNode.JUnitReporter["onTestRunEnd"]>[1]>;

export const open = Effect.fn("VitestRerun.open")(function* (vitestArgs: readonly string[], isRerun: boolean) {
	const { filter, options } = yield* Effect.try({
		catch: failWith("Vitest could not read its arguments"),
		try: () => VitestNode.parseCLI(["vitest", "run", ...vitestArgs]),
	});
	// A reporter from the command line would describe one attempt instead of the run, and the failed tests of a shard are already chosen.
	const { reporter: _reporter, shard, ...forwarded } = options;
	const coverage: string[] = [];
	const errors: UnhandledErrors[number][] = [];
	const attempt: VitestNode.Reporter = {
		onCoverage: (map) => {
			coverage.push(JSON.stringify(map));
		},
		onTestRunEnd: (_modules, unhandled) => {
			errors.push(...unhandled);
		},
	};
	const vitest = yield* Effect.acquireRelease(
		promise("Vitest could not start", () =>
			VitestNode.createVitest({
				...forwarded,
				// The Vitest CLI turns this on for a filter that names a line before it calls createVitest.
				...(filter.some((item) => item.includes(":")) ? { includeTaskLocation: true } : {}),
				...(isRerun || shard === undefined ? {} : { shard }),
				reporters: ["default", attempt],
				retry: 0,
				watch: false,
			}),
		),
		(instance) => Effect.promise(() => instance.close()),
	);
	// Every project appends the same default excludes to the one list they share, so a large workspace matches each source file against thousands of repeated patterns.
	vitest.config.coverage.exclude = [...new Set(vitest.config.coverage.exclude)];
	return {
		errors,
		read: (): AttemptResult => ({ coverage, files: vitest.state.getFiles(), root: vitest.config.root }),
		report: (files: Files, coverages: readonly string[], outputFile: string) =>
			promise("Vitest could not write the reports", async () => {
				for (const file of files) {
					vitest.state.collectFiles(vitest.getProjectByName(file.projectName ?? ""), [file]);
				}
				if (coverages.length > 1) {
					const provider = await vitest.createCoverageProvider();
					await provider?.mergeReports?.(coverages.map((map): unknown => JSON.parse(map)));
				}
				const junit = new VitestNode.JUnitReporter({
					addFileAttribute: true,
					classnameTemplate: ({ displayName, filepath }) => junitClassname(relative(vitest.config.root, filepath), displayName),
					outputFile,
				});
				await junit.onInit(vitest);
				await junit.onTestRunEnd(vitest.state.getTestModules(), errors);
			}),
		rerun: (selected: readonly { readonly fileId: string; readonly testIds?: string[] }[]) =>
			promise("Vitest could not rerun the failed tests", async () => {
				await vitest.standalone();
				const specifications = await vitest.globTestSpecifications();
				await vitest.runTestSpecifications(
					specifications.flatMap((spec) =>
						selected
							.filter((selection) => selection.fileId === spec.taskId)
							.map(({ testIds }) => spec.project.createSpecification(spec.moduleId, testIds === undefined ? {} : { testIds }, spec.pool)),
					),
				);
			}),
		start: () =>
			promise("Vitest could not run the tests", () => vitest.start(filter)).pipe(
				Effect.catchTag("VitestRerunError", (error) =>
					vitest.config.passWithNoTests && error.cause instanceof VitestNode.TestsNotFoundError ? Effect.void : Effect.fail(error),
				),
			),
	};
});
