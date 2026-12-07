import { Effect, Layer, Option, Schema } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Rpc, RpcGroup } from "effect/rpc";
import { expectTypeOf, it } from "vitest";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "#appHost.ts";
import { trustedOriginsCors } from "#trustedOriginsCors.ts";

const Api = RpcGroup.make(Rpc.make("read", { success: Schema.String }));
const shared = { group: Api, handlers: Api.toLayer({ read: () => Effect.succeed("ready") }), services: Layer.empty };
const routes = HttpRouter.add("*", "/api/export", Effect.succeed(HttpServerResponse.text("export"))).pipe(
	Layer.provide(trustedOriginsCors({ methods: ["GET"] })),
);
const sessions = Layer.succeed(SessionPolicy, { origin: () => true, provider: { get: () => Effect.succeed(Option.none()) } });

const withSessions = appHost({ ...shared, routes, sessions });
const loopback = appHost({ ...shared, policy: "loopback", routes });
const withoutRpc = appHost({ routes, services: Layer.empty });

it("a route that opts into trusted-origin CORS reads the session policy the host's sessions Layer provides", () => {
	expectTypeOf<SessionPolicy>().toExtend<Layer.Services<typeof routes>>();
	expectTypeOf<Layer.Services<typeof withSessions>>().toEqualTypeOf<never>();
});

it("a host given no sessions Layer leaves the route's SessionPolicy requirement unmet", () => {
	expectTypeOf<Layer.Services<typeof loopback>>().toEqualTypeOf<SessionPolicy>();
	expectTypeOf<Layer.Services<typeof withoutRpc>>().toEqualTypeOf<SessionPolicy>();
});
