import { Effect } from "effect";
import { routeOutbound } from "#server/routeOutbound.ts";
import { storyKit } from "#server/storyKit.ts";
import { fakeUrl } from "#test/outbound.ts";

interface Dispatcher {
	readonly dispatch: (options: { readonly origin: string | URL }, handler: unknown) => boolean;
}

function isDispatcher(value: unknown): value is Dispatcher {
	return typeof value === "object" && value !== null && "dispatch" in value && typeof value.dispatch === "function";
}

// Node's own dispatcher stands in for the network while a story runs, so no story needs a live third party. The outbound guard calls it
// through its dispatch method, so patching that method reaches beneath the guard.
const networkStandIn = Effect.acquireRelease(
	Effect.promise(async () => {
		await fetch("data:,");
		const dispatchers = new Set(
			["undici.globalDispatcher.1", "undici.globalDispatcher.2"].map((name) => Reflect.get(globalThis, Symbol.for(name))).filter(isDispatcher),
		);
		return [...dispatchers].map((dispatcher) => {
			const own = Object.getOwnPropertyDescriptor(dispatcher, "dispatch");
			const dispatch = dispatcher.dispatch.bind(dispatcher);
			Object.defineProperty(dispatcher, "dispatch", {
				configurable: true,
				value: (options: { readonly origin: string | URL }, handler: unknown) => dispatch({ ...options, origin: fakeUrl }, handler),
			});
			return { dispatcher, own };
		});
	}),
	(patched) =>
		Effect.sync(() => {
			for (const { dispatcher, own } of patched) {
				if (own === undefined) {
					Reflect.deleteProperty(dispatcher, "dispatch");
				} else {
					Object.defineProperty(dispatcher, "dispatch", own);
				}
			}
		}),
);

function networkKit(passthrough: boolean) {
	return storyKit({
		clock: "test",
		create: () => (passthrough ? Effect.as(networkStandIn, {}) : Effect.succeed({})),
		name: passthrough ? "network enabled" : "contained Node",
		outbound: {},
		outboundPassthrough: passthrough,
		stages: [],
		verbs: (_engine, story) => ({
			allowsPassthrough: () => {
				story.tell("another registration allows network passthrough");
				return routeOutbound({}, { passthrough: true });
			},
			requestsProvider: () =>
				Effect.promise(async () => {
					story.tell("the application requests GET https://api.github.com/user");
					try {
						const response = await fetch("https://api.github.com/user");
						const { method, name, path }: { readonly method: string; readonly name: string; readonly path: string } = await response.json();
						return `the ${name} server answered ${method} ${path}`;
					} catch {
						return "the application handled the fetch error";
					}
				}),
		}),
	});
}

export const containedNode = networkKit(false);
export const networkEnabled = networkKit(true);
export const composedNetwork = storyKit({ extends: [networkEnabled], name: "composed network" });
