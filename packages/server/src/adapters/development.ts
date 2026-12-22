import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

export interface DevelopmentOptions {
	readonly conditions?: readonly string[];
	readonly server: string;
	readonly worker?: string | undefined;
}

export const development = Effect.fn("Server.development")(function* ({ server, worker, conditions = [] }: DevelopmentOptions) {
	// A restart reads the code it compiled before. The default is the folder that Node itself uses for a compile cache without a name.
	const compileCache = yield* Config.String("NODE_COMPILE_CACHE").pipe(Config.withDefault(join(tmpdir(), "node-compile-cache")), Effect.orDie);
	const options = { env: { "NODE_COMPILE_CACHE": compileCache, "NODE_ENV": "development" }, extendEnv: true, inherit: true } as const;
	const args = [...conditions.map((condition) => `--conditions=${condition}`), "--watch"];
	const entries = worker === undefined ? [server] : [server, worker];
	const exited = yield* Effect.raceAll([
		...entries.map((entry) => runCommand(process.execPath, [...args, entry], options)),
		runCommand("pnpm", ["exec", "vite"], options),
	]);
	return exited.exitCode;
});

export function runDevelopment(options: DevelopmentOptions): void {
	NodeRuntime.runMain(
		development(options).pipe(
			Effect.tap((code) =>
				Effect.sync(() => {
					process.exitCode = code;
				}),
			),
			Effect.provide(NodeServices.layer),
		),
	);
}
