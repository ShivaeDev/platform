import process from "node:process";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Effect, Layer, Option, Result } from "effect";
import { hostPostgresBinaries } from "@shivaedev/local-postgres/server/hostPostgresBinaries.ts";
import { PostgresBinaries } from "@shivaedev/local-postgres/server/PostgresBinaries.ts";
import { missingCommand } from "@shivaedev/local-postgres/server/runCommand.ts";

const directory = Option.getOrUndefined(Effect.runSync(Config.String("PLATFORM_LOCAL_POSTGRES_BIN_DIRECTORY").pipe(Config.option)));
export const clusterServices = Layer.merge(NodeServices.layer, hostPostgresBinaries(directory).pipe(Layer.provide(NodeServices.layer)));

const installed = await Effect.runPromise(
	Effect.gen(function* () {
		return yield* PostgresBinaries;
	}).pipe(Effect.provide(clusterServices), Effect.result),
);
export const clusterBinariesInstalled = Result.isSuccess(installed);
if (Result.isFailure(installed)) {
	if (!missingCommand(installed.failure)) {
		throw installed.failure;
	}
	if (Effect.runSync(Config.String("CI").pipe(Config.withDefault("")))) {
		throw new Error(`CI requires host PostgreSQL binaries (missing ${installed.failure.command}); skipped stories prove nothing.`);
	}
	process.stderr.write(
		`Skipping disposable-cluster PostgreSQL settings stories: host PostgreSQL binaries are not installed (${installed.failure.command}).\n`,
	);
}
