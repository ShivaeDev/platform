import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Console, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { testPackages } from "#ci/testPackages.ts";

const program = Effect.gen(function* () {
	for (const { name } of testPackages(process.cwd())) {
		yield* Console.log(`Loading focused-test config for ${name}`);
		const { exitCode: code } = yield* runCommand(
			"pnpm",
			["--filter", name, "test", "__focused_config_smoke__/missing.spec.ts", "--passWithNoTests"],
			{
				inherit: true,
			},
		);
		if (code !== 0) {
			process.exitCode = code;
			return;
		}
	}
});

NodeRuntime.runMain(program.pipe(Effect.provide(NodeServices.layer)));
