import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { componentWork } from "@shivaedev/test-kits/ui/adapters/componentWork.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { inServerRender } from "@shivaedev/test-story/server/domDocument.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { makeAuth } from "#adapters/makeAuth.ts";
import { shelfApp } from "#test/shelf/app.ts";
import { shelfServer } from "#test/shelf/server.ts";
import { type SignedIn, sessionServer } from "#test/shelf/sessionServer.ts";
import { isLoadingPages } from "#ui/loadCode.ts";
import { prerenderApp } from "#ui/prerenderApp.ts";

// One browser with the app in it, beside the server that it asks.
export const openShelf = Effect.gen(function* () {
	const server = shelfServer();
	yield* domFetch(window.location.origin, { fetch: (url, init) => server.hears(String(url), String(init?.body)), location: window.location });
	const work = yield* componentWork;
	const signedIn: SignedIn = { as: null, guestsAskedFor: [], isSilent: false, misses: 0 };
	const auth = makeAuth({ fetch: sessionServer(signedIn) });
	const page: { container?: HTMLElement; go?: (steps: number) => void; href?: () => string; registry?: AtomRegistry } = {};
	const atom = Atom.transform(auth.session.atom, (get) => {
		page.registry = get.registry;
		return get(auth.session.atom);
	});
	const app = shelfApp({ ...auth, session: { ...auth.session, atom } }, server);
	yield* Effect.addFinalizer(() => forgetSession);
	function isBusy() {
		const { registry } = page;
		return registry === undefined || (registry.get(auth.session.atom).waiting && !signedIn.isSilent) || (isLoadingPages() && !server.isHoldingCode());
	}
	return {
		// The browser shows the page that the build wrote, and the app takes it over.
		finishedPage: Effect.fnUntraced(function* (path: string) {
			const pages = yield* inServerRender(prerenderApp(app));
			const root = document.createElement("div");
			root.innerHTML = pages.find((each) => each.path === path)?.body ?? "";
			return root;
		}),
		opens: Effect.fnUntraced(function* (path: string, root?: HTMLElement) {
			const { container, history } = yield* Effect.provide(mountedApp(app, path, root && { root }), work.services);
			page.container = container;
			page.go = history.go;
			page.href = () => history.location.href;
		}),
		page,
		pending: work.busyOr(isBusy),
		server,
		signedIn,
		work,
	};
});

export type OpenShelf = Effect.Success<typeof openShelf>;
