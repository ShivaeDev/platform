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
		const outcome = yield* runCommand("pnpm", args, { cwd, inherit: true }).pipe(
			Effect.map(({ exitCode }) => (exitCode === 0 ? undefined : `exit ${exitCode}`)),
			// A step killed for using too much memory has no exit code. Any other error means pnpm did not start, which every later step would repeat.
			Effect.catchIf(
				({ reason }) => reason.method === "exitCode",
				() => Effect.succeed("killed before it exited"),
			),
		);
		if (outcome !== undefined) {
			failed.push(`  pnpm ${args.slice(0, 2).join(" ")} (${outcome})`);
		}
	}
	if (failed.length > 0) {
		yield* Console.error([`quality: ci failed ${failed.length} of ${plural(steps.length, "step")}:`, ...failed].join("\n"));
		return yield* new GateFailed();
	}
	yield* Console.log(`quality: ci passed ${plural(steps.length, "step")}.`);
});
