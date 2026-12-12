import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

export interface DevelopmentOptions {
	readonly conditions?: readonly string[];
	readonly server: string;
	readonly worker?: string | undefined;
}

export const development = Effect.fn("Server.development")(function* ({ server, worker, conditions = [] }: DevelopmentOptions) {
	const options = { env: { "NODE_ENV": "development" }, extendEnv: true, inherit: true } as const;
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
