import { createServer } from "node:http";
import { Effect, Exit, Scope } from "effect";
import { loopbackServer } from "#server/adapters/loopback.ts";
import { forwardingProxy } from "#server/forwardingProxy.ts";
import { storyKit } from "#server/storyKit.ts";

export const proxyHost = storyKit({
	clock: "test",
	*create() {
		const hostScope = yield* Scope.fork(yield* Scope.Scope);
		const upstream = yield* loopbackServer(createServer()).pipe(Effect.provideService(Scope.Scope, hostScope));
		return { hostScope, proxyUrl: "", upstream };
	},
	inspect: ({ proxyUrl, upstream }) => ({ proxyUrl, upstream }),
	name: "forwarding proxy",
	stages: [],
	verbs: (engine, story) => ({
		asks: () => {
			story.tell("a client asks the host through the proxy");
			return Effect.promise(() => fetch(engine.proxyUrl).then(({ status }) => `HTTP ${status}`));
		},
		startsProxy: () =>
			Effect.gen(function* () {
				story.tell("the forwarding proxy starts in front of the host");
				engine.proxyUrl = (yield* forwardingProxy(engine.upstream)).url;
			}),
		stopsHost: () => {
			story.tell("the host stops listening");
			return Scope.close(engine.hostScope, Exit.void);
		},
	}),
});
