import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const runs = Effect.fnUntraced(function* (program: "migration.ts" | "process.ts", env: Readonly<Record<string, string>>) {
	const file = fileURLToPath(new URL(program, import.meta.url));
	const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, ["--conditions=@shivaedev/source", file], { env, extendEnv: false });
	return { exitCode, log: `${stdout}${stderr}`.replace(/^\[[\d:.]+\] /gmu, "") };
});

export const deployedApp = storyKit({
	create: () => Effect.succeed({}),
	layer: NodeServices.layer,
	name: "deployed app",
	stages: ["deployed"],
	verbs: (_, story) => ({
		migratesWith: (env: Readonly<Record<string, string>>) => {
			story.tell(`the migration runs with ${JSON.stringify(env)}`);
			return runs("migration.ts", env);
		},
		startsWith: (env: Readonly<Record<string, string>>) => {
			story.tell(`the app starts with ${JSON.stringify(env)}`);
			return runs("process.ts", env);
		},
	}),
});
