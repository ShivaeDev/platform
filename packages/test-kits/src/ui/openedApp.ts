import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import * as Socket from "effect/socket/Socket";
import type { Router } from "effect/ui";
import { isLoadingPages } from "@shivaedev/client/ui/loadCode.ts";
import type { SessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { connectionActivity } from "#contract/adapters/connectionActivity.ts";
import { visitorFetch } from "#contract/adapters/visitorFetch.ts";
import { replyGates } from "#contract/replyGates.ts";
import { componentWork } from "#ui/adapters/componentWork.ts";
import { heldSocket } from "#ui/adapters/heldSocket.ts";
import { pageSocket } from "#ui/adapters/pageSocket.ts";
import { mountedApp } from "#ui/mountedApp.ts";
import { outlineFaults } from "#ui/outlineFaults.ts";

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
	const gates = yield* replyGates;
	const connects = yield* Effect.provide(Socket.WebSocketConstructor, visitor.webSocketConstructor);
	let sockets = 0;
	yield* pageSocket((address) => {
		sockets += 1;
		return heldSocket(connects(address), String(sockets), gates);
	});
	yield* Effect.addFinalizer(() => forgetSession);
	const tracked = yield* connectionActivity({ connect: (_: undefined) => app.client }, gates.activity);
	const work = yield* componentWork;
	let page: AtomRegistry | undefined;
	const opened = mountedApp(app, route, {
		onConnect: (registry) => {
			tracked.app.connect(undefined, registry);
		},
		onOpen: (registry) => {
			page = registry;
			// A page for visitors reads with this registry, before anybody has signed in.
			tracked.app.connect(undefined, registry);
		},
	});
	const { announced, container, history, unmount } = yield* Effect.provide(opened, work.services);
	function isBusy() {
		if (page === undefined || isLoadingPages()) {
			return true;
		}
		const session = page.get(app.auth.session.atom);
		return (session.waiting && !AsyncResult.isFailure(session)) || page.get(app.auth.actions.signOut).waiting;
	}
	return {
		announced,
		driver: (tell: (line: string) => void) => {
			const driver = screenDriver({
				act: work.act,
				activity: tracked.activity,
				...(clock === undefined ? {} : { clock }),
				pending: work.busyOr(isBusy),
				root: container,
				sync: tracked.sync,
				tell,
				transport,
			});
			const settle: typeof driver.settle = (options) =>
				Effect.tap(driver.settle(options), () => {
					const faults = container.isConnected ? outlineFaults(container) : [];
					return faults.length === 0 ? Effect.void : Effect.die(new Error(`${history.location.pathname}: ${faults.join("\n")}`));
				});
			return { ...driver, settle };
		},
		history,
		holds: gates.holds,
		view: { container, unmount },
		visits: (address: string) =>
			Effect.sync(() => {
				window.history.pushState(null, "", address);
				window.dispatchEvent(new PopStateEvent("popstate"));
			}),
	};
});

export type OpenedApp = Effect.Success<ReturnType<typeof openedApp>>;
