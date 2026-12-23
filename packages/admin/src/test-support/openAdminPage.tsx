import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, Layer, Queue } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { RpcClient } from "effect/rpc";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { clientModule, type RegisteredSession } from "@shivaedev/react/client/module.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { adminApp, adminScreen } from "#client/adminApp.ts";
import { JobsView } from "#client/JobsView.ts";
import { RoleNamesContext } from "#client/RoleNamesContext.ts";
import { UsersView } from "#client/UsersView.ts";
import { JobsPage } from "#jobs/Page.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { AdminShell } from "#test/AdminShell.tsx";
import { clientRuntime } from "#test/clientRuntime.ts";
import { homeModule } from "#test/homeModule.tsx";
import { PeopleApp } from "#test/PeopleApp.tsx";
import { SessionsScreen } from "#test/SessionsScreen.tsx";
import { UsersPage } from "#users/Page.ts";

export interface Browser {
	readonly protocol: Layer.Layer<RpcClient.Protocol>;
	readonly roleNames: Readonly<Record<string, string>>;
	readonly session: RegisteredSession | null;
	readonly sessionId: string;
	readonly signOut: Effect.Effect<void>;
	readonly tell: (line: string) => void;
}

function adminScreens({ roleNames, sessionId }: Browser, signOut: Atom.AtomResultFn<void, void>) {
	return clientModule({}, () => ({}), {
		admin: [
			adminScreen(UsersPage, (users) => ({
				component: () => (
					<RoleNamesContext.Provider value={roleNames}>
						<UsersView api={users} />
					</RoleNamesContext.Provider>
				),
			})),
			adminScreen(SessionsPage, (sessions) => ({
				component: () => <SessionsScreen currentSessionId={sessionId} list={sessions.list.query} revoke={sessions.revoke} signOut={signOut} />,
			})),
			adminScreen(JobsPage, (jobs) => ({
				component: () => <JobsView api={jobs} />,
			})),
		],
	});
}

export const openAdminPage = Effect.fnUntraced(function* (browser: Browser, path: string) {
	const session = Atom.make(browser.session);
	// The app forgets its session once the server has ended it, which shows the signed-out pages.
	const signOut = Atom.fn<void>()((_, get) => Effect.tap(browser.signOut, () => Effect.sync(() => get.set(session, null))));
	const screens = adminScreens(browser, signOut);
	const runtime = yield* clientRuntime;
	const connections = yield* Queue.unbounded<void>();
	runtime.addGlobalLayer(
		Layer.succeed(RpcClient.ConnectionHooks, {
			onConnect: Effect.asVoid(Queue.offer(connections, undefined)),
			onDisconnect: Queue.clear(connections).pipe(Effect.asVoid),
		}),
	);
	const tracked = yield* connectionActivity(
		clientApp([homeModule, screens, adminApp({ modules: [screens], shell: AdminShell })], {
			protocol: browser.protocol,
			runtime,
			url: "http://localhost/rpc",
		}),
	);
	const history = createMemoryHistory({ initialEntries: [path] });
	const { container, registry } = yield* render(
		<PeopleApp
			app={tracked.app}
			history={history}
			session={{ atom: Atom.make((get) => AsyncResult.success(get(session))), refresh: Effect.succeed(browser.session) }}
			signOut={signOut}
		/>,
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
		reconnected: Queue.take(connections),
		sync: tracked.sync,
	};
});

export type OpenPage = Effect.Success<ReturnType<typeof openAdminPage>>;
