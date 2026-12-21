import { createMemoryHistory } from "@tanstack/react-router";
import { username } from "better-auth/plugins";
import { Effect, Option, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { activityScreenSignal, type ClientActivityState, clientActivity, isClientIdle } from "@shivaedev/contract/clientActivity.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { adminApp, adminScreen } from "#client/adminApp.ts";
import { UsersView } from "#client/UsersView.ts";
import { ReadUsers } from "#permissions.ts";
import { Access } from "#test/Access.ts";
import { AdminShell } from "#test/AdminShell.tsx";
import { browserZone } from "#test/browserZone.ts";
import { clientRuntime } from "#test/clientRuntime.ts";
import { postgresLayer, testDatabase } from "#test/jobsEngine.ts";
import { mappedTables } from "#test/mappedTables.ts";
import { NotFound } from "#test/NotFound.tsx";
import { makeUsersEngine, usersEngine } from "#test/usersEngine.ts";
import { availability, rowOf, screenOf, usersReadouts } from "#test/usersScreenReadouts.ts";
import { UsersPage } from "#users/Page.ts";

type ScreenSignal = ReturnType<typeof activityScreenSignal>;

type Engine = Effect.Success<typeof usersEngine> & {
	actor: string;
	activity: Option.Option<(settled?: (state: ClientActivityState) => boolean) => ScreenSignal>;
	container: Option.Option<HTMLElement>;
	readonly sessions: Map<string, Headers>;
};

function driverFor(engine: Engine, tell: (line: string) => void, settled?: (state: ClientActivityState) => boolean) {
	// The view's client exists only once the screen opens, after the verbs are made.
	function signal() {
		return Option.getOrThrow(engine.activity)(settled);
	}
	return screenDriver({
		act: async (action) => {
			await reactAct(action);
		},
		activity: Object.assign(Stream.unwrap(Effect.sync(signal)), { current: Effect.suspend(() => signal().current) }),
		pending: () => screenOf(engine).querySelector('[role="status"]') !== null,
		root: () => screenOf(engine),
		tell,
	});
}

function usersScreenKit(engineEffect: typeof usersEngine) {
	return storyKit({
		around: withIsolatedDatabase,
		clock: "test",
		create: () =>
			Effect.map(engineEffect, (engine) => ({
				...engine,
				activity: Option.none<(settled?: (state: ClientActivityState) => boolean) => ScreenSignal>(),
				actor: "alice",
				container: Option.none<HTMLElement>(),
				sessions: new Map<string, Headers>(),
			})),
		layer: postgresLayer,
		name: "admin users screen",
		runIf: testDatabase,
		stages: ["users", "caller", "screen", "page"],
		verbs: (engine, story) => {
			const driver = driverFor(engine, story.tell);
			const idle = driverFor(engine, story.tell, isClientIdle);
			return {
				alert: () => Effect.sync(() => screenOf(engine).querySelector('[role="alert"]')?.textContent ?? "no alert"),
				assignFromAnotherClient: (actor: string, userId: string, role: typeof Access.Role.Type) => {
					story.tell(`${actor} assigns ${role} to ${userId} from another client`);
					return engine.clientAs(actor).pipe(Effect.flatMap((client) => client["admin.users.changeRole"]({ role, userId })));
				},
				authenticates: (name: string) => {
					const headers = engine.sessions.get(name);
					if (headers === undefined) {
						throw new Error(`${name} has not signed in`);
					}
					return Effect.map(engine.authenticates(headers), (signedIn) => (signedIn ? "signed in" : "signed out"));
				},
				cancelDeletion: () => Effect.andThen(driver.click({ name: "Cancel", role: "button" }), driver.settle()),
				chooseRole: (name: string, role: string) => Effect.andThen(driver.within(rowOf(engine, name)).select("select", role), driver.settle()),
				deleteControl: (name: string) =>
					Effect.sync(() => availability(rowOf(engine, name).querySelector<HTMLButtonElement>('button[aria-label^="Delete "]'), "no delete control")),
				deleteFromAnotherClient: (actor: string, userId: string) => {
					story.tell(`${actor} deletes ${userId} from another client`);
					return engine.clientAs(actor).pipe(
						Effect.flatMap((client) => client["admin.users.delete"]({ userId })),
						Effect.as("deleted"),
						Effect.catchTag("Forbidden", ({ _tag }) => Effect.succeed(_tag)),
					);
				},
				deletePastTheApp: (name: string) => {
					story.tell(`${name}'s account is removed through the auth adapter, so no live update announces it`);
					return Effect.asVoid(engine.deletePastTheApp(name));
				},
				deleteUser: (name: string) =>
					Effect.gen(function* () {
						const row = driver.within(rowOf(engine, name));
						yield* row.click({ name: `Delete ${name}@app.test`, role: "button" });
						yield* driver.click({ name: "Confirm delete", role: "button" });
						yield* driver.settle();
					}),
				deletionConfirmation: () =>
					Effect.sync(() => screenOf(engine).querySelector('fieldset[aria-label="Confirm user deletion"] p')?.textContent ?? "no confirmation"),
				deletionLogs: () =>
					Effect.sync(() =>
						engine.logs
							.filter(({ message }) => JSON.stringify(message).includes("User deleted"))
							.map(({ annotations }) => ({ actor: annotations.actorId, user: annotations.targetId })),
					),
				nextUsers: () => Effect.andThen(driver.click({ name: "Next users", role: "button" }), driver.settle()),
				nextUsersButton: () =>
					Effect.sync(() => {
						const button = [...screenOf(engine).querySelectorAll("button")].find(({ textContent }) => textContent === "Next users");
						return availability(button, "missing");
					}),
				noteOwners: () => engine.noteOwners,
				openDeletion: (name: string) => driver.within(rowOf(engine, name)).click({ name: `Delete ${name}@app.test`, role: "button" }),
				previousUsers: () => Effect.andThen(driver.click({ name: "Previous users", role: "button" }), driver.settle()),
				refreshUsers: () => Effect.andThen(driver.click({ name: "Refresh users", role: "button" }), idle.settle()),
				registerPastTheApp: (name: string) => {
					story.tell(`${name} registers through the auth adapter, so no live update announces the new account`);
					return Effect.asVoid(engine.register(name, "user"));
				},
				...usersReadouts(engine, driver),
			};
		},
	});
}

export const usersScreen = usersScreenKit(usersEngine);
export const mappedUsersScreen = usersScreenKit(makeUsersEngine(mappedTables));
export const usernameUsersScreen = usersScreenKit(makeUsersEngine({ plugins: [username()] }));

export const cannotAssignRoles = usersScreen.trait("caller", "carol reads users without permission to assign roles", (engine) => {
	engine.actor = "carol";
});

export const bobCanAssignRoles = usersScreen.trait("users", "alice has made bob a delegate who can assign roles", function* (engine) {
	const client = yield* engine.clientAs("alice");
	yield* client["admin.users.changeRole"]({ role: "delegate", userId: "bob" });
});

export const bobSignedIn = usersScreen.trait("users", "bob is signed in", function* (engine) {
	engine.sessions.set("bob", yield* engine.signIn("bob"));
});

export const bobIsSteward = usersScreen.trait("users", "alice has made bob a steward who may delete users but not assign roles", function* (engine) {
	const client = yield* engine.clientAs("alice");
	yield* client["admin.users.changeRole"]({ role: "steward", userId: "bob" });
	engine.actor = "bob";
});

export const twentyOneUsers = usersScreen.trait(
	"users",
	"eighteen more registered users fill a twenty-user page and start another",
	function* (engine) {
		for (let index = 1; index <= 18; index += 1) {
			yield* engine.register(`d${String(index).padStart(2, "0")}`, "user");
		}
	},
);

const openView = Effect.fnUntraced(function* (engine: Engine) {
	const protocol = yield* engine.protocolAs(engine.actor);
	const runtime = yield* clientRuntime;
	const client = makeClient({ users: UsersPage.contract }, { protocol, runtime, url: "http://localhost/rpc" });
	engine.activity = Option.some((settled) => activityScreenSignal(clientActivity(client), settled));
	const view = yield* render(
		<UsersView
			changeRole={client.Client.runtime.fn(client.api.users.changeRole.run)}
			deleteUser={client.api.users.delete}
			list={client.api.users.list.query}
			roles={Access.Role.literals}
		/>,
	);
	engine.container = Option.some(view.container);
	yield* driverFor(engine, () => undefined).settle();
});

export const viewOpen = usersScreen.trait(
	"screen",
	"the users view is open on its first page, in a browser whose time zone is Europe/Berlin",
	function* (engine) {
		yield* browserZone("Europe/Berlin");
		yield* openView(engine);
	},
);

// The view reads the role names its admin area declares, so the area is mounted the way an app mounts it.
const openInArea = Effect.fnUntraced(function* (engine: Engine, roleNames: Readonly<Record<string, string>>) {
	const protocol = yield* engine.protocolAs(engine.actor);
	const runtime = yield* clientRuntime;
	const usersModule = clientModule({}, () => ({}), {
		admin: [
			adminScreen(UsersPage, (users) => {
				const changeRole = users.changeRole.runtime.fn(users.changeRole.run);
				return {
					component: () => <UsersView changeRole={changeRole} deleteUser={users.delete} list={users.list.query} roles={Access.Role.literals} />,
				};
			}),
		],
	});
	const area = adminApp({ modules: [usersModule], roleNames, shell: AdminShell });
	const tracked = yield* connectionActivity(clientApp([usersModule, area], { protocol, runtime, url: "http://localhost/rpc" }));
	engine.activity = Option.some(tracked.activity);
	const view = yield* render(
		<SessionApp
			app={tracked.app}
			auth={{ signOut: Atom.fn<void>()(() => Effect.void) }}
			history={createMemoryHistory({ initialEntries: ["/admin/users"] })}
			notFound={NotFound}
			recheck={() => undefined}
			session={{ user: { id: engine.actor, permissions: [ReadUsers] } }}
		/>,
	);
	engine.container = Option.some(view.container);
	yield* driverFor(engine, () => undefined).settle();
});

export function openInAreaNaming(roleNames: Readonly<Record<string, string>>) {
	return usersScreen.trait("screen", `the users page is open in an admin area that names the roles ${JSON.stringify(roleNames)}`, (engine) =>
		openInArea(engine, roleNames),
	);
}

export const aliceChoseUsername = usernameUsersScreen.trait("users", "alice signed up with the username AliceW; bob has none", (engine) =>
	engine.setUsername("alice", "AliceW"),
);

export const onLastPage = usersScreen.trait("page", "the view has moved to the last page", (engine) => {
	const driver = driverFor(engine, () => undefined);
	return Effect.andThen(driver.click({ name: "Next users", role: "button" }), driver.settle());
});
