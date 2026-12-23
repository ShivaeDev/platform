import { createServer, type RequestListener } from "node:http";
import { Effect, Exit, Scope } from "effect";
import { loopbackServer } from "#server/adapters/loopback.ts";
import { type ForwardingProxyOptions, forwardingProxy } from "#server/forwardingProxy.ts";
import { storyKit } from "#server/storyKit.ts";

const namesItsCaller: RequestListener = (request, response) => {
	response.end(` to a caller at ${request.socket.remoteAddress}`);
};

export const proxyHost = storyKit({
	clock: "test",
	*create() {
		const hostScope = yield* Scope.fork(yield* Scope.Scope);
		const url = yield* loopbackServer(createServer(namesItsCaller)).pipe(Effect.provideService(Scope.Scope, hostScope));
		yield* loopbackServer(createServer(namesItsCaller), { host: "::1", port: Number(new URL(url).port) }).pipe(
			Effect.provideService(Scope.Scope, hostScope),
		);
		const upstream = new URL(url);
		upstream.hostname = "localhost";
		return { hostScope, proxyUrl: "", upstream: upstream.origin };
	},
	inspect: ({ proxyUrl, upstream }) => ({ proxyUrl, upstream }),
	name: "forwarding proxy",
	stages: [],
	verbs: (engine, story) => ({
		asks: () => {
			story.tell("a client asks the host through the proxy");
			return Effect.promise(() => fetch(engine.proxyUrl).then(async (response) => `HTTP ${response.status}${await response.text()}`));
		},
		startsProxy: (options: ForwardingProxyOptions = {}) =>
			Effect.gen(function* () {
				story.tell("the forwarding proxy starts in front of the host");
				engine.proxyUrl = (yield* forwardingProxy(engine.upstream, options)).url;
			}),
		stopsHost: () => {
			story.tell("the host stops listening");
			return Scope.close(engine.hostScope, Exit.void);
		},
	}),
});
