import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import { type ComponentType, createElement } from "react";
import type { RootOptions } from "react-dom/client";
import type { Auth } from "@shivaedev/client/Auth.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { type ClientApp, clientApp } from "@shivaedev/react/client/app.ts";
import type { ClientModule } from "@shivaedev/react/client/module.ts";
import { act, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { connectionActivity } from "#contract/adapters/connectionActivity.ts";
import { heldReplies } from "#contract/heldReplies.ts";

export interface OpenedAppOptions extends RootOptions {
	readonly App: ComponentType<{ readonly app: ClientApp; readonly auth: Auth; readonly history: RouterHistory }>;
	readonly clock?: ScreenClock;
	readonly host: { readonly origin: string };
	readonly modules: readonly ClientModule[];
	readonly route: string;
	readonly visitor: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "protocol" | "request">;
}

async function withBodyForNode(init: RequestInit = {}) {
	return init.body instanceof Blob ? { ...init, body: await init.body.arrayBuffer() } : init;
}

export const openedApp = Effect.fn("TestKits.openedApp")(function* ({ App, clock, host, modules, route, visitor, ...root }: OpenedAppOptions) {
	const send = Effect.runPromiseWith(yield* Effect.context());
	const fetch = yield* domFetch(host.origin, {
		fetch: async (input, init) => send(visitor.request(input.toString(), await withBodyForNode(init))),
		location: window.location,
	});
	const auth = makeAuth({ fetch });
	const network = yield* heldReplies(visitor.protocol);
	const { activity, app, sync } = yield* connectionActivity(
		clientApp(modules, { protocol: network.protocol, runtime: yield* storyRuntime }),
		network.activity,
	);
	const history = createMemoryHistory({ initialEntries: [route] });
	// Better Auth reads the address of the page itself, such as the request that a consent screen answers.
	function showAddress() {
		window.location.href = new URL(history.location.href, host.origin).href;
	}
	showAddress();
	yield* Effect.acquireRelease(
		Effect.sync(() => history.subscribe(showAddress)),
		(unsubscribe) => Effect.sync(unsubscribe),
	);
	yield* Effect.addFinalizer(() => forgetSession);
	const view = yield* render(createElement(App, { app, auth, history }), root);
	function pending() {
		const session = view.registry.get(auth.session.atom);
		// A failed session check waits for its next retry, which a clock that stands still never reaches.
		return (session.waiting && session._tag !== "Failure") || view.registry.get(auth.actions.signOut).waiting;
	}
	return {
		driver: (tell: (line: string) => void) =>
			screenDriver({
				act: reactAct,
				activity,
				...(clock === undefined ? {} : { clock }),
				pending,
				root: () => view.container,
				sync,
				tell,
				transport: fetch.pending,
			}),
		history,
		holds: (operation: string) => Effect.map(network.holds(operation), (reply) => ({ ...reply, delivers: act(reply.delivers) })),
		view,
		visits: (address: string) => act(Effect.sync(() => history.push(address))),
	};
});

export type OpenedApp = Effect.Success<ReturnType<typeof openedApp>>;
