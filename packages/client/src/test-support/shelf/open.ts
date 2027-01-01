import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { forgetSession, type VerifiedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { componentWork } from "@shivaedev/test-kits/ui/adapters/componentWork.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { makeAuth } from "#adapters/makeAuth.ts";
import { shelfApp } from "#test/shelf/app.ts";
import { sessionOf } from "#test/shelf/people.ts";
import { shelfServer } from "#test/shelf/server.ts";
import { isLoadingPages } from "#ui/loadCode.ts";

// One browser with the app in it, beside the server that it asks.
export const openShelf = Effect.gen(function* () {
	const server = shelfServer();
	const work = yield* componentWork;
	const signedIn: { as: VerifiedSession | null } = { as: null };
	// The server of the app, for who somebody is.
	const auth = makeAuth({
		fetch: (input) => {
			if (String(input).endsWith("/sign-in/anonymous")) {
				signedIn.as = sessionOf("Guest", false);
			}
			return Promise.resolve(Response.json(signedIn.as));
		},
	});
	const page: { container?: HTMLElement; go?: (steps: number) => void; href?: () => string; registry?: AtomRegistry } = {};
	const atom = Atom.transform(auth.session.atom, (get) => {
		page.registry = get.registry;
		return get(auth.session.atom);
	});
	const app = shelfApp({ ...auth, session: { ...auth.session, atom } }, server);
	yield* Effect.addFinalizer(() => forgetSession);
	function isBusy() {
		const { registry } = page;
		return registry === undefined || registry.get(auth.session.atom).waiting || (isLoadingPages() && !server.isHoldingCode());
	}
	return {
		opens: Effect.fnUntraced(function* (path: string) {
			const { container, history } = yield* Effect.provide(mountedApp(app, path), work.services);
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
