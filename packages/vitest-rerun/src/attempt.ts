import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Console, Effect, Exit, Runtime } from "effect";
import { runAttempt } from "#runAttempt.ts";

if (import.meta.main) {
	const [attempt = "1", scratch = ".", outputDir = ".", ...vitestArgs] = process.argv.slice(2);
	NodeRuntime.runMain(
		runAttempt({ attempt: Number(attempt), outputDir, scratch, vitestArgs }).pipe(
			Effect.catchTag("VitestRerunError", (error) =>
				Effect.as(Console.error(`vitest-rerun: ${error.message}`, ...(error.cause === undefined ? [] : [error.cause])), true),
			),
			Effect.provide(NodeServices.layer),
		),
		{ teardown: (exit, onExit) => (Exit.isSuccess(exit) ? onExit(Number(exit.value)) : Runtime.defaultTeardown(exit, onExit)) },
	);
}
