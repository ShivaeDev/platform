import { Console, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { coverageArgs } from "#adapters/coverageArgs.ts";
import { GateFailed } from "#failure.ts";
import { plural } from "#report/plural.ts";

export const ci = Effect.fn("Cli.ci")(function* (cwd: string, coverage = false) {
	const scripts = ["lint", "typecheck", "build", "test"].map((script) => ["run", script, ...(script === "test" && coverage ? coverageArgs : [])]);
	const steps = [["peers", "check"], ...scripts];
	const failed: string[] = [];
	for (const args of steps) {
		yield* Console.log(`quality: running \`pnpm ${args.join(" ")}\``);
		const { exitCode } = yield* runCommand("pnpm", args, { cwd, inherit: true });
		if (exitCode !== 0) {
			failed.push(`  pnpm ${args.slice(0, 2).join(" ")} (exit ${exitCode})`);
		}
	}
	if (failed.length > 0) {
		yield* Console.error([`quality: ci failed ${failed.length} of ${plural(steps.length, "step")}:`, ...failed].join("\n"));
		return yield* new GateFailed();
	}
	yield* Console.log(`quality: ci passed ${plural(steps.length, "step")}.`);
});
