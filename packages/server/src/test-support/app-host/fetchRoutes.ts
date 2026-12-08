import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { appHost } from "#appHost.ts";
import { sessions } from "#test/app-host/fixture.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import type { HostState } from "#test/app-host/state.ts";
import { host } from "#test/app-host/story.ts";

const FORWARDING = ["cf-connecting-ip", "forwarded", "x-forwarded-for", "x-real-ip"];

function routes(state: HostState, upstreamUrl: string) {
	const echo = HttpRouter.add(
		"POST",
		"/fetch/echo",
		fetchRoute((request, client) =>
			Effect.promise(async () => {
				const body = await request.text();
				state.calls.push(body);
				const forwarded = Object.fromEntries(FORWARDING.flatMap((name) => (request.headers.has(name) ? [[name, request.headers.get(name)]] : [])));
				return Response.json({ body, client, forwarded, method: request.method });
			}),
		),
	);
	const relay = HttpRouter.add(
		"POST",
		"/fetch/upstream",
		fetchRoute((request) => Effect.promise(() => fetch(`${upstreamUrl}/answer`, { signal: request.signal }))),
	);
	return Layer.merge(echo, relay);
}

export const fetchRoutes = host.trait("configured", "the application serves Fetch API routes through fetchRoute", function* (state) {
	const server = yield* fakeHttpService({ routes: { answer: { path: "/answer", reply: () => ({ body: "upstream answer" }) } } });
	state.upstream = { hold: yield* server.hold("answer"), server };
	state.build = () =>
		appHost({
			config: state.config,
			group: Ping,
			handlers: pingHandlers,
			routes: routes(state, server.url),
			services: Layer.empty,
			sessions: Layer.succeed(SessionPolicy, sessions(state.lookups)),
		});
});
