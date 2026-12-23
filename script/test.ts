import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { postgresTestEnvironment } from "#lib/postgresTestEnvironment.ts";
import { relatedArguments } from "#test/relatedArguments.ts";

const program = Effect.gen(function* () {
	const env = yield* postgresTestEnvironment;
	let args = process.argv.slice(2);
	const workspace = args.includes("--workspace");
	const ciShard = workspace && args.includes("--ci-shard");
	const vitest = ["--config", `${process.cwd()}/script/test/vitest.config.ts`, "--configLoader", "native"];
	let command = workspace ? ["exec", "vitest", "run", ...vitest] : ["--recursive", "--workspace-concurrency=1", "--if-present", "test"];
	if (ciShard) {
		command = ["node", "--conditions=@shivaedev/source", "packages/vitest-rerun/src/cli.ts", "--output-dir", ".ci", "--reruns", "1", "--", ...vitest];
	}
	if (workspace) {
		const { exitCode: prepared } = yield* runCommand("pnpm", ["--recursive", "--workspace-concurrency=1", "--if-present", "test:prepare"], {
			inherit: true,
		});
		if (prepared !== 0) {
			process.exitCode = prepared;
			return;
		}
		// It reads the generated modules too, so it comes after they are written.
		const related = args.includes("--vitest-choice") ? args : yield* relatedArguments(`${process.cwd()}/`, args);
		if (related === undefined) {
			return;
		}
		args = related;
	}
	const tests = yield* runCommand(
		"node",
		[
			"--conditions=@shivaedev/source",
			"packages/heavy-lock/src/cli.ts",
			"--",
			"pnpm",
			...command,
			...args.filter((arg) => !["--workspace", "--ci-shard", "--vitest-choice"].includes(arg)),
		],
		{ env, extendEnv: true, inherit: true, interactive: true },
	);
	process.exitCode = tests.exitCode;
});

NodeRuntime.runMain(program.pipe(Effect.provide(NodeServices.layer)));
