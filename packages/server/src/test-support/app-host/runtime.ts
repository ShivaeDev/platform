import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Context, Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { requests } from "#test/app-host/requests.ts";
import { RuntimeValue } from "#test/app-host/runtimeLayer.ts";
import { type HostState, runtimeOf } from "#test/app-host/state.ts";

const decodeJson = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown));

export function readRuntimeValue(state: HostState, override?: string, fromContext = false) {
	const runtime = runtimeOf(state);
	function value() {
		return runtime.runPromise(
			Effect.map(fromContext ? runtime.contextEffect : Effect.context(), (services) => Context.getUnsafe(services, RuntimeValue)),
		);
	}
	return override === undefined
		? value()
		: Effect.runPromise(
				runtime
					.withCurrentServices(async () => {
						await Promise.resolve();
						return value();
					})
					.pipe(Effect.provideService(RuntimeValue, override)),
			);
}
export function runtimeVerbs(state: HostState, tell: (line: string) => void) {
	function response(path: string) {
		return requests(state, tell)
			.request(path)
			.pipe(
				Effect.flatMap((result) =>
					result.status === HttpStatus.fromLiteral("OK")
						? Effect.succeed(result.body)
						: Effect.fail(new Error(`Runtime route returned ${result.status}: ${result.body}`)),
				),
			);
	}
	return {
		abortedRun: (run: "runPromise" | "runPromiseExit") => {
			tell(`a ${run} call is aborted while its effect waits forever`);
			return response(`/runtime/cancellation?run=${run}`).pipe(Effect.flatMap(decodeJson));
		},
		callbackFailure: () => {
			tell("a withCurrentServices callback throws, and another rejects");
			return response("/runtime/callback-failure").pipe(Effect.flatMap(decodeJson));
		},
		callbackServices: () => {
			tell("a withCurrentServices callback reads currentServices(), and so does code outside any callback");
			return response("/runtime/callback-services").pipe(Effect.flatMap(decodeJson));
		},
		developmentRuntimes: () => {
			tell("two development runtimes are made with one cache key and both answer native RPC");
			return response("/runtime/development");
		},
		nestedRuntimeServices: () => {
			tell("withCurrentServices runs inside another and overrides one of the outer services");
			return response("/runtime/nested").pipe(Effect.flatMap(decodeJson));
		},
		productionRuntimes: (nodeEnvironment: string | undefined) => {
			tell(
				`two production runtimes are made with one cache key ${nodeEnvironment === undefined ? "without NODE_ENV" : `under NODE_ENV=${nodeEnvironment}`} and both answer native RPC`,
			);
			return commandOutput(process.execPath, ["--conditions=@shivaedev/source", fileURLToPath(import.meta.resolve("#test/runtimeProduction.ts"))], {
				env: nodeEnvironment === undefined ? {} : { "NODE_ENV": nodeEnvironment },
			}).pipe(
				Effect.map((stdout) => stdout.trim()),
				Effect.provide(NodeServices.layer),
			);
		},
		recreatedDevelopmentRuntime: () => {
			tell("a cached development runtime is disposed and its key is used again");
			return response("/runtime/recreation").pipe(Effect.flatMap(decodeJson));
		},
		runtimeExit: () => {
			tell("runPromiseExit reads the application layer's value");
			return response("/runtime/exit").pipe(Effect.flatMap(decodeJson));
		},
		runtimeFailure: () => {
			tell("runPromise and runPromiseExit run an effect that fails with a typed error");
			return response("/runtime/failure").pipe(Effect.flatMap(decodeJson));
		},
		runtimeLayerFailure: () => {
			tell("a runtime whose application layer fails to build is run");
			return response("/runtime/layer-failure").pipe(Effect.flatMap(decodeJson));
		},
		runtimeValue: (override?: string, fromContext = false) => {
			tell(
				`runPromise reads the application value${override === undefined ? "" : ` inside withCurrentServices with ${override}`}${fromContext ? " through contextEffect" : ""}`,
			);
			const params = new URLSearchParams({ context: String(fromContext), ...(override === undefined ? {} : { override }) });
			return response(`/runtime/value?${params}`);
		},
	};
}
