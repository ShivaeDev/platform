import { Effect, Layer } from "effect";
import type * as Socket from "effect/socket/Socket";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import type { VisitorRequest } from "@shivaedev/test-story/server/httpVisitor.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { site } from "#test/site.ts";

export interface SiteBrowser {
	readonly request: (path: string, init?: VisitorRequest) => Effect.Effect<Response, unknown>;
	readonly tell: (line: string) => void;
	readonly webSocketConstructor: Layer.Layer<Socket.WebSocketConstructor>;
}

// A dialog takes the focus and gives it back some painted frames after it opens or closes.
function isDialogMoving(container: HTMLElement) {
	const dialog = container.querySelector(".kit-dialog");
	return dialog !== null && (dialog.matches("[data-closed]") || !dialog.contains(document.activeElement));
}

// Somebody whom a mailed link signs in gets a page of their own, and building it sends no request to wait for.
function isPageWaiting(container: HTMLElement) {
	return container.childElementCount === 0 || container.querySelector("[aria-busy=true]") !== null;
}

export const openedSite = Effect.fnUntraced(function* (origin: string, { request, tell, webSocketConstructor }: SiteBrowser, path: string) {
	const send = Effect.runPromiseWith(yield* Effect.context());
	const fetch = yield* domFetch(origin, {
		fetch: (input, init) => {
			const { pathname, search } = new URL(String(input));
			return send(request(`${pathname}${search}`, init));
		},
		location: window.location,
	});
	yield* Effect.addFinalizer(() => forgetSession);
	const { app, client } = site({ url: `${origin}/rpc`, webSocketConstructor: Layer.fresh(webSocketConstructor) }, { fetch }, (registry) =>
		tracked.app.connect(undefined, registry),
	);
	const tracked = yield* connectionActivity({ connect: (_: undefined) => client });
	const { container, history, unmount } = yield* mountedApp(app, path);
	const driver = screenDriver({
		act: reactAct,
		activity: tracked.activity,
		pending: () => isDialogMoving(container) || isPageWaiting(container),
		root: container,
		sync: tracked.sync,
		tell,
		transport: fetch.pending,
	});
	yield* driver.settle();
	return { container, driver, history, unmount };
});

export type OpenedSite = Effect.Success<ReturnType<typeof openedSite>>;
