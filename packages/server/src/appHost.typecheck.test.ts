import { type Config, Context, Effect, Layer, Option, Schema } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Rpc, RpcGroup } from "effect/rpc";
import { Migrator, SqlClient } from "effect/sql";
import { expectTypeOf, it } from "vitest";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AppHostOptions } from "#AppHostInput.ts";
import { appHost } from "#appDatabase.ts";
import { rpcHandlers } from "#rpcHandlers.ts";

class Required extends Context.Service<Required, string>()("@shivaedev/server/host-test/Required") {}
class BuildFailure extends Schema.TaggedError<BuildFailure>()("BuildFailure", {}) {}
const Api = RpcGroup.make(Rpc.make("read", { success: Schema.String }));
const handlers = rpcHandlers(Api, { read: () => Required });
const options = {
	group: Api,
	handlers,
	migrations: { loader: Migrator.fromRecord({}) },
	postgresSettings: {},
	sessions: Layer.succeed(SessionPolicy, { origin: () => true, provider: { get: () => Effect.succeed(Option.none()) } }),
};
const incomplete = appHost(options);
const complete = appHost({ ...options, services: Layer.effect(Required, Effect.fail(new BuildFailure())) });
const sqlHandlers = rpcHandlers(Api, { read: () => SqlClient.SqlClient.pipe(Effect.as("ready")) });
const withoutDatabase = appHost({ group: Api, handlers: sqlHandlers, policy: "loopback" });
const withDatabase = appHost({ ...options, handlers: sqlHandlers });
const withoutServices = appHost({ group: Api, handlers: rpcHandlers(Api, { read: () => Effect.succeed("ready") }), sessions: options.sessions });
const localWithDatabase = appHost({ group: Api, handlers: sqlHandlers, migrations: options.migrations, policy: "loopback", postgresSettings: {} });
type TypedOptions<
	TServices = never,
	TServiceError = never,
	TServiceRequirements = never,
	TPreflight = never,
	TPreflightError = never,
	TPreflightRequirements = never,
> = AppHostOptions<
	RpcGroup.Rpcs<typeof Api>,
	Layer.Success<typeof handlers>,
	never,
	Required,
	TServices,
	TServiceError,
	TServiceRequirements,
	never,
	TPreflight,
	TPreflightError,
	TPreflightRequirements
>;
const typedOptions: TypedOptions = options;
const failingRouteHost = appHost({
	group: Api,
	handlers: rpcHandlers(Api, { read: () => Effect.succeed("ready") }),
	policy: "loopback",
	routes: HttpRouter.add("GET", "/failed", Effect.fail(new BuildFailure())),
	services: Layer.empty,
});
const typedHost = appHost(typedOptions);
it("host composition preserves application requirements and build failures", () => {
	expectTypeOf<Layer.Services<typeof failingRouteHost>>().toEqualTypeOf<never>();
	expectTypeOf<Layer.Services<typeof incomplete>>().toEqualTypeOf<Required>();
	expectTypeOf<Layer.Services<typeof complete>>().toEqualTypeOf<never>();
	expectTypeOf<Extract<Layer.Error<typeof complete>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
	expectTypeOf<Extract<Layer.Error<typeof complete>, Config.ConfigError>>().toEqualTypeOf<Config.ConfigError>();
	expectTypeOf<Layer.Services<typeof withoutDatabase>>().toEqualTypeOf<SqlClient.SqlClient>();
	expectTypeOf<Layer.Services<typeof withDatabase>>().toEqualTypeOf<never>();
	expectTypeOf<Layer.Services<typeof withoutServices>>().toEqualTypeOf<never>();
	expectTypeOf<Layer.Error<typeof withoutServices>>().not.toBeUnknown();
	expectTypeOf<Layer.Services<typeof localWithDatabase>>().toEqualTypeOf<never>();
	expectTypeOf<Extract<Layer.Success<typeof localWithDatabase>, SessionPolicy>>().toEqualTypeOf<never>();
	expectTypeOf<Layer.Services<typeof typedHost>>().toEqualTypeOf<Required>();
});

it("annotated options require a Layer for declared service types", () => {
	// @ts-expect-error Declared service outputs must be supplied by a Layer.
	const missingServices: TypedOptions<Required> = options;
	void missingServices;
	expectTypeOf(options).not.toExtend<TypedOptions<never, BuildFailure>>();
	expectTypeOf(options).not.toExtend<TypedOptions<never, never, Required>>();
	const suppliedOptions: TypedOptions<Required> = { ...options, services: Layer.succeed(Required, "ready") };
	const suppliedHost = appHost(suppliedOptions);
	expectTypeOf<Layer.Services<typeof suppliedHost>>().toEqualTypeOf<never>();
});

const deferred = appHost({
	application: Effect.gen(function* () {
		yield* Required;
		yield* SqlClient.SqlClient;
		yield* Effect.fail(new BuildFailure());
		return { group: Api, handlers: sqlHandlers, sessions: options.sessions };
	}),
	migrations: options.migrations,
	postgresSettings: {},
});
it("deferred construction preserves its requirements and typed failures while supplying SQL and scope", () => {
	expectTypeOf<Layer.Services<typeof deferred>>().toEqualTypeOf<Required>();
	expectTypeOf<Extract<Layer.Error<typeof deferred>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
});

class PreflightInput extends Context.Service<PreflightInput, string>()("@shivaedev/server/host-test/PreflightInput") {}
const preflight = Layer.effect(Required, PreflightInput.pipe(Effect.flatMap(() => Effect.fail(new BuildFailure()))));
const preflightHttp = appHost({ group: Api, handlers, policy: "loopback", preflight });
const preflightDatabase = appHost({ ...options, migrations: { loader: Required.pipe(Effect.as([])) }, preflight });
const preflightDeferred = appHost({
	application: Required.pipe(Effect.as({ group: Api, handlers, policy: "loopback" as const })),
	migrations: { loader: Required.pipe(Effect.as([])) },
	postgresSettings: {},
	preflight,
});
it("preflight supplies host requirements and exposes its services, typed errors and external requirements", () => {
	expectTypeOf<Layer.Services<typeof preflightHttp>>().toEqualTypeOf<PreflightInput>();
	expectTypeOf<Layer.Services<typeof preflightDatabase>>().toEqualTypeOf<PreflightInput>();
	expectTypeOf<Layer.Services<typeof preflightDeferred>>().toEqualTypeOf<PreflightInput>();
	expectTypeOf<Extract<Layer.Success<typeof preflightHttp>, Required>>().toEqualTypeOf<Required>();
	expectTypeOf<Extract<Layer.Success<typeof preflightDatabase>, Required>>().toEqualTypeOf<Required>();
	expectTypeOf<Extract<Layer.Success<typeof preflightDeferred>, Required>>().toEqualTypeOf<Required>();
	expectTypeOf<Extract<Layer.Error<typeof preflightHttp>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
	expectTypeOf<Extract<Layer.Error<typeof preflightDatabase>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
	expectTypeOf<Extract<Layer.Error<typeof preflightDeferred>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
});

it("annotated options require a preflight Layer for declared services, errors or requirements", () => {
	// @ts-expect-error Declared preflight outputs must be supplied by a Layer.
	const missingPreflight: TypedOptions<never, never, never, Required> = options;
	void missingPreflight;
	expectTypeOf(options).not.toExtend<TypedOptions<never, never, never, never, BuildFailure>>();
	expectTypeOf(options).not.toExtend<TypedOptions<never, never, never, never, never, PreflightInput>>();
	const suppliedOptions: TypedOptions<never, never, never, Required, BuildFailure, PreflightInput> = { ...options, preflight };
	const suppliedHost = appHost(suppliedOptions);
	expectTypeOf<Layer.Services<typeof suppliedHost>>().toEqualTypeOf<PreflightInput>();
	expectTypeOf<Extract<Layer.Success<typeof suppliedHost>, Required>>().toEqualTypeOf<Required>();
	expectTypeOf<Extract<Layer.Error<typeof suppliedHost>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
});

const routeOptions = {
	group: Api,
	handlers: rpcHandlers(Api, { read: () => Effect.succeed("ready") }),
	policy: "loopback" as const,
	routes: HttpRouter.add("GET", "/metadata", Required.pipe(Effect.map(HttpServerResponse.text))),
};
const routeIncomplete = appHost(routeOptions);
const routeComplete = appHost({ ...routeOptions, services: Layer.succeed(Required, "metadata") });
const routeMigrated = appHost({ postgresSettings: {}, ...routeOptions, migrations: options.migrations });
const routeDeferred = appHost({ application: Effect.succeed(routeOptions), migrations: options.migrations, postgresSettings: {} });
const routeFailing = appHost({ ...routeOptions, routes: HttpRouter.use(() => Effect.fail(new BuildFailure())) });
it("preserves HTTP route requirements and construction errors through direct, migrated and deferred hosts", () => {
	expectTypeOf<Layer.Services<typeof routeIncomplete>>().toEqualTypeOf<Required>();
	expectTypeOf<Layer.Services<typeof routeComplete>>().toEqualTypeOf<never>();
	expectTypeOf<Layer.Services<typeof routeMigrated>>().toEqualTypeOf<Required>();
	expectTypeOf<Layer.Services<typeof routeDeferred>>().toEqualTypeOf<Required>();
	expectTypeOf<Extract<Layer.Error<typeof routeFailing>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
});
