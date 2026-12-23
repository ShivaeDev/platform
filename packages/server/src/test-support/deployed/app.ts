import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { ConfigProvider, Effect, Layer } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { deployedHost } from "#test/deployed/host.ts";

const runs = Effect.fnUntraced(function* (args: readonly string[], env: Readonly<Record<string, string>>) {
	const file = fileURLToPath(new URL("../shipped-app/main.ts", import.meta.url));
	const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, ["--conditions=@shivaedev/source", file, ...args], {
		env,
		extendEnv: false,
	});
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
			return runs(["migrate"], env);
		},
		// The same host without a process of its own, for the many settings whose line NodeRuntime logs in the same way.
		refusalWith: (env: Readonly<Record<string, string>>) => {
			story.tell(`the app starts with ${JSON.stringify(env)}`);
			return Layer.build(deployedHost).pipe(
				Effect.scoped,
				Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env })),
				Effect.match({ onFailure: (error) => (error instanceof Error ? error.stack : String(error)), onSuccess: () => "the app started" }),
			);
		},
		runs: (...args: readonly string[]) => {
			story.tell(`the operator runs node main.ts ${args.join(" ")}`);
			return runs(args, {});
		},
		startsWith: (env: Readonly<Record<string, string>>) => {
			story.tell(`the app starts with ${JSON.stringify(env)}`);
			return runs(["start"], env);
		},
	}),
});
