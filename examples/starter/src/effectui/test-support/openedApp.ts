import { Effect, Layer } from "effect";
import { Router } from "effect/ui";
import { BrowserHost, BrowserRouter } from "effect/ui/html";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { notesApp } from "#effectui/App.ts";
import { makeAuth } from "#effectui/platform.ts";
import { AppRoute } from "#effectui/routes.ts";
import { startHost } from "#test-support/host.ts";

export const appScreen = Effect.fn("EffectUi.appScreen")(function* ({
	account,
	route,
}: {
	readonly account: { readonly name: string };
	readonly route: string;
}) {
	const host = yield* startHost();
	const visitor = yield* host.signedIn(account.name, {});
	const send = Effect.runPromiseWith(yield* Effect.context());
	const fetch = yield* domFetch(host.baseUrl, {
		fetch: async (input, init) => send(visitor.request(input.toString(), init)),
		location: window.location,
	});
	// Links are followed by the browser's router alone, so the story uses it on happy-dom's window.
	window.location.href = new URL(route, host.baseUrl).href;
	let connected = (_registry: Parameters<NonNullable<NonNullable<Parameters<typeof notesApp>[0]>["onConnect"]>>[0]) => {};
	const { App, made } = notesApp({
		auth: makeAuth(fetch),
		onConnect: (registry) => connected(registry),
		protocol: visitor.protocol,
		runtime: yield* storyRuntime,
	});
	const { activity, app, sync } = yield* connectionActivity({ connect: () => made });
	connected = (registry) => void app.connect(undefined, registry);
	const container = document.body.appendChild(document.createElement("div"));
	yield* Effect.addFinalizer(() => Effect.sync(() => container.remove()));
	yield* Layer.build(BrowserHost.mount(App, Router.props(AppRoute), container).pipe(Layer.provide(BrowserRouter.layer({ routes: AppRoute }))));
	return {
		driver: (tell: (line: string) => void) =>
			screenDriver({
				activity,
				// Nothing is on the screen while the services of a signed-in person are still being built.
				pending: () => container.querySelector("main") === null,
				root: () => container,
				sync,
				tell,
				transport: fetch.pending,
			}),
		history: {
			get location() {
				return window.location;
			},
		},
		host,
		view: { container },
		visitor,
	};
});
