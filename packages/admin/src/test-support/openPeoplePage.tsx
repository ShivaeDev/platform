import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, type Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { RpcClient } from "effect/rpc";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { clientModule, type RegisteredSession } from "@shivaedev/react/client/module.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { adminApp, adminScreen } from "#client/adminApp.ts";
import { RoleNamesContext } from "#client/RoleNamesContext.ts";
import { UsersView } from "#client/UsersView.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { Access } from "#test/Access.ts";
import { AdminShell } from "#test/AdminShell.tsx";
import { clientRuntime } from "#test/clientRuntime.ts";
import { homeModule } from "#test/homeModule.tsx";
import { PeopleApp } from "#test/PeopleApp.tsx";
import { SessionsScreen } from "#test/SessionsScreen.tsx";
import { UsersPage } from "#users/Page.ts";

export interface Browser {
	readonly protocol: Layer.Layer<RpcClient.Protocol>;
	readonly roleNames: Readonly<Record<string, string>>;
	readonly sessionId: string;
	readonly signOut: Effect.Effect<void>;
	readonly tell: (line: string) => void;
	readonly user: { readonly id: string; readonly role: typeof Access.Role.Type };
}

function peoplePages({ roleNames, sessionId }: Browser, signOut: Atom.AtomResultFn<void, void>) {
	return clientModule({}, () => ({}), {
		admin: [
			adminScreen(UsersPage, (users) => {
				const changeRole = users.changeRole.runtime.fn(users.changeRole.run);
				return {
					component: () => (
						<RoleNamesContext.Provider value={roleNames}>
							<UsersView changeRole={changeRole} deleteUser={users.delete} list={users.list.query} roles={Access.Role.literals} />
						</RoleNamesContext.Provider>
					),
				};
			}),
			adminScreen(SessionsPage, (sessions) => ({
				component: () => <SessionsScreen currentSessionId={sessionId} list={sessions.list.query} revoke={sessions.revoke} signOut={signOut} />,
			})),
		],
	});
}

export const openPeoplePage = Effect.fnUntraced(function* (browser: Browser, path: "/admin/sessions" | "/admin/users") {
	const { user } = browser;
	const session = Atom.make<RegisteredSession | null>({ user: { id: user.id, permissions: Access.grants(user.role) } });
	// The app forgets its session once the server has ended it, which shows the signed-out pages.
	const signOut = Atom.fn<void>()((_, get) => Effect.tap(browser.signOut, () => Effect.sync(() => get.set(session, null))));
	const people = peoplePages(browser, signOut);
	const tracked = yield* connectionActivity(
		clientApp([homeModule, people, adminApp({ modules: [people], shell: AdminShell })], {
			protocol: browser.protocol,
			runtime: yield* clientRuntime,
			url: "http://localhost/rpc",
		}),
	);
	const history = createMemoryHistory({ initialEntries: [path] });
	const { container } = yield* render(<PeopleApp app={tracked.app} history={history} session={session} signOut={signOut} />);
	const driver = screenDriver({
		act: reactAct,
		activity: tracked.activity,
		pending: () => container.querySelector('[role="status"]') !== null,
		root: container,
		sync: tracked.sync,
		tell: browser.tell,
	});
	yield* driver.settle();
	return { container, driver };
});

export type OpenPage = Effect.Success<ReturnType<typeof openPeoplePage>>;
