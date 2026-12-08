import { Effect, Layer } from "effect";
import { Authenticated, RequestTracing } from "@shivaedev/identity/middleware.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { sessions } from "#test/app-host/fixture.ts";
import { AuthenticatedPing, Ping, pingHandlers } from "#test/app-host/ping.ts";
import { host } from "#test/app-host/story.ts";

export const defectiveRpc = host.trait("configured", "an untraced loopback RPC handler defects", (state) => {
	function build() {
		return appHost({
			config: state.config,
			group: Ping,
			handlers: rpcHandlers(Ping, { ping: () => Effect.die(new Error("password=hidden-defect-password")) }),
			policy: "loopback",
		});
	}
	state.build = build;
});

export function tracingDeclaration(position: "omitted" | "first" | "last") {
	return host.trait("configured", `the shared group's tracing declaration is ${position}`, (state) => {
		const authenticated = AuthenticatedPing;
		function build() {
			const options = { config: state.config, handlers: pingHandlers, sessions: Layer.succeed(SessionPolicy, sessions(state.lookups)) };
			if (position === "omitted") {
				return appHost({ ...options, group: authenticated });
			}
			const group = position === "first" ? Ping.middleware(RequestTracing).middleware(Authenticated) : authenticated.middleware(RequestTracing);
			return appHost({ ...options, group });
		}
		state.build = build;
	});
}

export const traceEcho = host.trait("configured", "a loopback handler returns its trace without an installed exporter", (state) => {
	function build() {
		return appHost({
			config: state.config,
			group: Ping,
			handlers: rpcHandlers(Ping, { ping: () => Effect.map(Effect.currentParentSpan, (span) => span.traceId).pipe(Effect.orDie) }),
			policy: "loopback",
		});
	}
	state.build = build;
});
