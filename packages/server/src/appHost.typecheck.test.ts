import { type Config, Context, Effect, Layer, Option, Schema } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Rpc, RpcGroup } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { expectTypeOf } from "vitest";
import { permission } from "@shivaedev/access/permission.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";

class Required extends Context.Service<Required, string>()("@shivaedev/server/host-test/Required") {}
class BuildFailure extends Schema.TaggedError<BuildFailure>()("BuildFailure", {}) {}
const Api = RpcGroup.make(Rpc.make("read", { success: Schema.String }));
const handlers = rpcHandlers(Api, { read: () => Required });
const options = {
	group: Api,
	handlers,
	sessions: Layer.succeed(SessionPolicy, { origin: () => true, provider: { get: () => Effect.succeed(Option.none()) } }),
};
const incomplete = appHost(options);
const complete = appHost({ ...options, services: Layer.effect(Required, Effect.fail(new BuildFailure())) });
const sqlHandlers = rpcHandlers(Api, { read: () => SqlClient.SqlClient.pipe(Effect.as("ready")) });
const withoutDatabase = appHost({ group: Api, handlers: sqlHandlers, policy: "loopback" });
const withoutServices = appHost({ group: Api, handlers: rpcHandlers(Api, { read: () => Effect.succeed("ready") }), sessions: options.sessions });
const Guarded = RpcGroup.make(Rpc.make("publish", { success: Schema.String }).middleware(permissionMiddleware(permission("notes.publish"))));
const guardedHandlers = rpcHandlers(Guarded, { publish: () => Effect.succeed("published") });
const guarded = appHost({ group: Guarded, handlers: guardedHandlers, sessions: options.sessions });
const failingRouteHost = appHost({
	group: Api,
	handlers: rpcHandlers(Api, { read: () => Effect.succeed("ready") }),
	policy: "loopback",
	routes: HttpRouter.add("GET", "/failed", Effect.fail(new BuildFailure())),
	services: Layer.empty,
});
expectTypeOf<Layer.Services<typeof failingRouteHost>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof incomplete>>().toEqualTypeOf<Required>();
expectTypeOf<Layer.Services<typeof complete>>().toEqualTypeOf<never>();
expectTypeOf<Extract<Layer.Error<typeof complete>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
expectTypeOf<Extract<Layer.Error<typeof complete>, Config.ConfigError>>().toEqualTypeOf<Config.ConfigError>();
expectTypeOf<Layer.Services<typeof withoutDatabase>>().toEqualTypeOf<SqlClient.SqlClient>();
expectTypeOf<Layer.Services<typeof withoutServices>>().toEqualTypeOf<never>();
// The host brings the check of every permission that an operation names.
expectTypeOf<Layer.Services<typeof guarded>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Error<typeof withoutServices>>().not.toBeUnknown();
expectTypeOf<Extract<Layer.Success<typeof withoutDatabase>, SessionPolicy>>().toEqualTypeOf<never>();

const routeOptions = {
	group: Api,
	handlers: rpcHandlers(Api, { read: () => Effect.succeed("ready") }),
	policy: "loopback" as const,
	routes: HttpRouter.add("GET", "/metadata", Required.pipe(Effect.map(HttpServerResponse.text))),
};
const routeIncomplete = appHost(routeOptions);
const routeComplete = appHost({ ...routeOptions, services: Layer.succeed(Required, "metadata") });
const routeFailing = appHost({ ...routeOptions, routes: HttpRouter.use(() => Effect.fail(new BuildFailure())) });
expectTypeOf<Layer.Services<typeof routeIncomplete>>().toEqualTypeOf<Required>();
expectTypeOf<Layer.Services<typeof routeComplete>>().toEqualTypeOf<never>();
expectTypeOf<Extract<Layer.Error<typeof routeFailing>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
