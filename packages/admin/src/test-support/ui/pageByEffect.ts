import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { Browser } from "#test/Browser.ts";
import { readySite } from "#test/ui/readySite.ts";
import { watchedRuntime } from "#test/watchedRuntime.ts";

// A dialog takes the focus and gives it back some painted frames after it opens or closes.
function isDialogMoving(container: HTMLElement) {
	const dialog = container.querySelector("[role=alertdialog]");
	return dialog !== null && (dialog.matches("[data-closed]") || !dialog.contains(document.activeElement));
}

export const pageByEffect = Effect.fnUntraced(function* (browser: Browser, path: string) {
	const pages: { registry?: AtomRegistry.AtomRegistry } = {};
	const session = Atom.keepAlive(Atom.make<RememberedSession | null>(browser.session));
	const atom = Atom.make((get) => {
		pages.registry = get.registry;
		return AsyncResult.success(get(session));
	});
	const signOut = Atom.fn<void>()(() => browser.signOut);
	const end = Effect.as(
		Effect.map(AtomRegistry.AtomRegistry, (registry) => registry.set(session, null)),
		null,
	);
	const { reconnected, runtime } = yield* watchedRuntime;
	const { app, client } = readySite(
		{ actions: { signOut }, session: { atom, end, refresh: Effect.succeed(browser.session) } },
		{ protocol: browser.protocol, runtime, url: "http://localhost/rpc" },
		(registry) => tracked.app.connect(undefined, registry),
	);
	const tracked = yield* connectionActivity({ connect: (_: undefined) => client });
	const { container, history } = yield* mountedApp(app, path);
	const driver = screenDriver({
		act: reactAct,
		activity: tracked.activity,
		// The sign-out is an HTTP request, which the RPC activity does not see.
		pending: () => pages.registry?.get(signOut).waiting === true || isDialogMoving(container),
		root: container,
		sync: tracked.sync,
		tell: browser.tell,
	});
	yield* driver.settle();
	return {
		address: () => history.location.href,
		container,
		driver,
		learnsSession: (current: RememberedSession | null) =>
			Effect.andThen(
				Effect.sync(() => pages.registry?.set(session, current)),
				driver.settle(),
			),
		reconnected,
		sync: tracked.sync,
	};
});
