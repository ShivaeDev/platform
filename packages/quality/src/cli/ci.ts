import { Console, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { GateFailed } from "#failure.ts";

const coverageArgs = [
	"--coverage",
	"--coverage.provider=v8",
	"--coverage.reporter=lcov",
	"--coverage.reportOnFailure",
	"--coverage.reportsDirectory=coverage",
	"--reporter=default",
	"--reporter=junit",
	"--outputFile.junit=coverage/junit.xml",
];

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
