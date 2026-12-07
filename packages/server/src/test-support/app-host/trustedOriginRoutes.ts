import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { trustedOrigins } from "@shivaedev/identity/server/trustedOrigins.ts";
import { appHost } from "#appHost.ts";
import { sessions } from "#test/app-host/fixture.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { host } from "#test/app-host/story.ts";
import { trustedOriginsCors } from "#trustedOriginsCors.ts";

export function trustedOriginRoutes(allow: readonly string[]) {
	return host.trait("configured", "an application route opts into CORS for identity's trusted origins, and another does not", (state) => {
		function handled(name: string) {
			return Effect.sync(() => {
				state.calls.push(name);
				return HttpServerResponse.text(name);
			});
		}
		const routes = Layer.merge(
			HttpRouter.add("*", "/api/export", handled("export")).pipe(
				Layer.provide(trustedOriginsCors({ headers: ["Content-Type"], methods: ["GET", "POST"] })),
			),
			HttpRouter.add("*", "/api/plain", handled("plain")),
		);
		state.build = () =>
			appHost({
				config: state.config,
				group: Ping,
				handlers: pingHandlers,
				routes,
				services: Layer.empty,
				sessions: Layer.succeed(SessionPolicy, { ...sessions(state.lookups), origin: trustedOrigins({ allow, missing: "allow" }) }),
			});
	});
}
