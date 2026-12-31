import { Console, Effect, Path } from "effect";
import { Command, Flag } from "effect/cli";
import type { GenerateReport } from "#report.ts";

const printReport = Effect.fn("Build.printReport")(function* ({ lists, modules }: GenerateReport) {
	let upToDate = 0;
	for (const { output, status } of [...modules, ...lists]) {
		if (status === "written") {
			yield* Console.log(`${output}: written`);
		} else if (status === "removed") {
			yield* Console.log(`${output}: removed, its module is gone`);
		} else {
			upToDate += 1;
		}
	}
	if (upToDate > 0) {
		yield* Console.log(`Generated files already up to date: ${upToDate}`);
	}
	if (modules.length === 0) {
		yield* Console.log("No file of the project calls defineModule.");
	}
});

// The development server starts from the same file and waits for whatever this command loads.
export const generateCommand = Command.make("generate", { check: Flag.Boolean("check").pipe(Flag.withDefault(false)) }, ({ check }) =>
	Effect.gen(function* () {
		const { Compiler } = yield* Effect.promise(() => import("#compiler/service.ts"));
		const { generate } = yield* Effect.promise(() => import("#generate.ts"));
		const path = yield* Path.Path;
		const report = yield* generate(path.resolve(), { check }).pipe(
			Effect.tapErrorTag("GenerateFailed", ({ problems }) => Effect.forEach(problems, (problem) => Console.error(problem))),
			Effect.provide(Compiler.layer),
		);
		yield* printReport(report);
	}),
).pipe(
	Command.withDescription(
		"Write src/generated/<module>.ts for every defineModule call of the project in the current directory, src/generated/server/modules.ts listing every exported registration written satisfies AppModule, src/generated/client/modules.ts listing every exported clientModule(...) and src/generated/client/adminScreens.ts listing every exported adminScreen(...) outside server code, and remove each generated file whose module is gone; --check writes nothing and fails on a missing, stale or orphaned file",
	),
);
