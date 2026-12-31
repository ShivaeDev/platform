import { Effect, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import * as Socket from "effect/socket/Socket";
import type { Router } from "effect/ui";
import type { SessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { connectionActivity } from "#contract/adapters/connectionActivity.ts";
import { visitorFetch } from "#contract/adapters/visitorFetch.ts";
import { componentWork } from "#ui/adapters/componentWork.ts";
import { pageSocket } from "#ui/adapters/pageSocket.ts";
import { mountedApp } from "#ui/mountedApp.ts";

export interface OpenedAppOptions {
	readonly app: SessionApp<Router.Services>;
	readonly clock?: ScreenClock;
	readonly host: { readonly origin: string };
	readonly route: string;
	readonly visitor: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "request" | "webSocketConstructor">;
}

// Opens the whole app in the page of the story, as this visitor's browser would, against a running host.
export const openedApp = Effect.fn("TestKits.openedApp")(function* ({ app, clock, host, route, visitor }: OpenedAppOptions) {
	const { pending: transport } = yield* visitorFetch(host.origin, visitor);
	yield* pageSocket(yield* Effect.provide(Socket.WebSocketConstructor, visitor.webSocketConstructor));
	yield* Effect.addFinalizer(() => forgetSession);
	const tracked = yield* connectionActivity({ connect: (_: undefined) => app.client });
	const work = yield* componentWork;
	let page: AtomRegistry | undefined;
	const opened = mountedApp(app, route, {
		onConnect: (registry) => {
			tracked.app.connect(undefined, registry);
		},
		onOpen: (registry) => {
			page = registry;
		},
	});
	const { announced, container, history, unmount } = yield* Effect.provide(opened, work.services);
	function pending() {
		if (page === undefined || work.isPending()) {
			return true;
		}
		const session = page.get(app.auth.session.atom);
		return (session.waiting && !AsyncResult.isFailure(session)) || page.get(app.auth.actions.signOut).waiting;
	}
	const signal = Object.assign(
		Stream.map(work.changes, () => ({ pending: pending() })),
		{ current: Effect.sync(() => ({ pending: pending() })) },
	);
	return {
		announced,
		driver: (tell: (line: string) => void) =>
			screenDriver({
				act: work.act,
				activity: tracked.activity,
				...(clock === undefined ? {} : { clock }),
				pending: signal,
				root: container,
				sync: tracked.sync,
				tell,
				transport,
			}),
		history,
		view: { container, unmount },
		visits: (address: string) =>
			Effect.sync(() => {
				window.history.pushState(null, "", address);
				window.dispatchEvent(new PopStateEvent("popstate"));
			}),
	};
});

export type OpenedApp = Effect.Success<ReturnType<typeof openedApp>>;
