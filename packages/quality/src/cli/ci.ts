import { Console, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { coverageArgs } from "#adapters/coverageArgs.ts";
import { GateFailed } from "#failure.ts";

export const ci = Effect.fn("Cli.ci")(function* (cwd: string, coverage = false) {
	const scripts = ["lint", "typecheck", "build", "test"].map((script) => ["run", script, ...(script === "test" && coverage ? coverageArgs : [])]);
	for (const args of [["peers", "check"], ...scripts]) {
		yield* Console.log(`quality: running \`pnpm ${args.join(" ")}\``);
		const { exitCode: code } = yield* runCommand("pnpm", args, { cwd, inherit: true });
		if (code !== 0) {
			yield* Console.error(`quality: pnpm ${args.join(" ")} failed (exit ${code}).`);
			return yield* new GateFailed();
		}
	}
});
