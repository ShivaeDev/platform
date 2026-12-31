import { createMemoryHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { clientApp } from "@shivaedev/react/client/app.ts";
import type { RegisteredSession } from "@shivaedev/react/client/module.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { adminApp } from "#client/adminApp.ts";
import { RoleNamesContext } from "#client/RoleNamesContext.ts";
import type { Browser } from "#test/Browser.ts";
import { homeModule } from "#test/homeModule.tsx";
import { PeopleApp } from "#test/PeopleApp.tsx";
import { watchedRuntime } from "#test/watchedRuntime.ts";

export const pageByReact = Effect.fnUntraced(function* (browser: Browser, path: string) {
	const session = Atom.make<RegisteredSession | null>(browser.session);
	// The app forgets its session once the server has ended it, which shows the signed-out pages.
	const signOut = Atom.fn<void>()((_, get) => Effect.tap(browser.signOut, () => Effect.sync(() => get.set(session, null))));
	const { reconnected, runtime } = yield* watchedRuntime;
	const tracked = yield* connectionActivity(
		clientApp([homeModule, adminApp({ screens: [] })], {
			protocol: browser.protocol,
			runtime,
			url: "http://localhost/rpc",
		}),
	);
	const history = createMemoryHistory({ initialEntries: [path] });
	const { container, registry } = yield* render(
		<RoleNamesContext value={browser.roleNames}>
			<PeopleApp
				app={tracked.app}
				history={history}
				session={{ atom: Atom.make((get) => AsyncResult.success(get(session))), end: Effect.succeed(null), refresh: Effect.succeed(browser.session) }}
				signOut={signOut}
			/>
		</RoleNamesContext>,
	);
	const driver = screenDriver({
		act: reactAct,
		activity: tracked.activity,
		// The sign-out is an HTTP request, which the RPC activity does not see.
		pending: () => registry.get(signOut).waiting,
		root: container,
		sync: tracked.sync,
		tell: browser.tell,
	});
	yield* driver.settle();
	return {
		address: () => history.location.href,
		container,
		driver,
		learnsSession: (current: RegisteredSession | null) =>
			Effect.promise(() => reactAct(async () => registry.set(session, current))).pipe(Effect.andThen(driver.settle())),
		reconnected,
		sync: tracked.sync,
	};
});
