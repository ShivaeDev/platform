import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Effect, Layer, Option, Result } from "effect";
import { hostPostgresBinaries } from "#server/hostPostgresBinaries.ts";
import { PostgresBinaries } from "#server/PostgresBinaries.ts";
import { missingCommand } from "#server/runCommand.ts";

const directory = Option.getOrUndefined(Effect.runSync(Config.String("PLATFORM_LOCAL_POSTGRES_BIN_DIRECTORY").pipe(Config.option)));
export const appServices = Layer.merge(NodeServices.layer, hostPostgresBinaries(directory).pipe(Layer.provide(NodeServices.layer)));

const installed = await Effect.runPromise(
	Effect.gen(function* () {
		return yield* PostgresBinaries;
	}).pipe(Effect.provide(appServices), Effect.result),
);
if (Result.isFailure(installed)) {
	if (!missingCommand(installed.failure)) {
		throw installed.failure;
	}
	if (Effect.runSync(Config.String("CI").pipe(Config.withDefault("")))) {
		throw new Error(`CI requires host PostgreSQL binaries (missing ${installed.failure.command}); skipped stories prove nothing.`);
	}
}
export const appBinariesInstalled = Result.isSuccess(installed)
	? { configured: true, requirement: "install the host PostgreSQL binaries" }
	: { configured: false, requirement: `install the host PostgreSQL binaries (missing ${installed.failure.command})` };
