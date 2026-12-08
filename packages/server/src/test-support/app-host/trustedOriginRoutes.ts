import { Effect, Layer, Schema } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { NativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { trustedOrigins } from "@shivaedev/identity/server/trustedOrigins.ts";
import { appHost } from "#appHost.ts";
import { sessions } from "#test/app-host/fixture.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { host } from "#test/app-host/story.ts";

export function trustedOriginRoutes(allow: readonly string[], native: readonly string[] = []) {
	return host.trait(
		"configured",
		"the host trusts identity's browser and native origins and serves application routes that declare no CORS",
		(state) => {
			function handled(name: string) {
				return Effect.sync(() => {
					state.calls.push(name);
					return HttpServerResponse.text(name);
				});
			}
			state.build = () =>
				appHost({
					config: state.config,
					group: Ping,
					handlers: pingHandlers,
					routes: Layer.mergeAll(
						HttpRouter.add("*", "/api/export", handled("export")),
						HttpRouter.add("GET", "/api/me", handled("me")),
						HttpRouter.add(
							"GET",
							"/api/cookie",
							Effect.map(HttpServerRequest.HttpServerRequest, (request) => HttpServerResponse.text(request.headers.cookie ?? "no cookie")),
						),
					),
					services: Layer.empty,
					sessions: Layer.succeed(SessionPolicy, {
						...sessions(state.lookups),
						nativeOrigins: Schema.decodeUnknownSync(NativeOrigins)(native),
						origin: trustedOrigins({ allow, missing: "allow" }),
					}),
				});
		},
	);
}
