import { username } from "better-auth/plugins";
import { Effect, Option, Stream } from "effect";
import { act } from "react";
import {
	activityScreenSignal,
	type ClientActivity,
	type ClientActivityState,
	clientActivity,
	isClientIdle,
} from "@shivaedev/contract/clientActivity.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { DateDisplay } from "#client/timestampText.ts";
import { UsersView } from "#client/UsersView.ts";
import { Access } from "#test/Access.ts";
import { browserZone } from "#test/browserZone.ts";
import { clientRuntime } from "#test/clientRuntime.ts";
import { postgresConfigured, postgresLayer } from "#test/jobsEngine.ts";
import { mappedTables } from "#test/mappedTables.ts";
import { makeUsersEngine, usersEngine } from "#test/usersEngine.ts";
import { availability, rowOf, screenOf, usersReadouts } from "#test/usersScreenReadouts.ts";
import { UsersPage } from "#users/Page.ts";

type Engine = Effect.Success<typeof usersEngine> & {
	actor: string;
	activity: Option.Option<ClientActivity>;
	container: Option.Option<HTMLElement>;
	readonly sessions: Map<string, Headers>;
};

Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });

function driverFor(engine: Engine, tell: (line: string) => void, settled?: (state: ClientActivityState) => boolean) {
	// The view's client exists only once the screen opens, after the verbs are made.
	function signal() {
		return activityScreenSignal(Option.getOrThrow(engine.activity), settled);
	}
	return screenDriver({
		act: async (action) => {
			await act(action);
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
				activity: Option.none<ClientActivity>(),
				actor: "alice",
				container: Option.none<HTMLElement>(),
				sessions: new Map<string, Headers>(),
			})),
		layer: postgresLayer,
		name: "admin users screen",
		runIf: postgresConfigured,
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
							.map(({ annotations }) => ({ actor: annotations.actorId, user: annotations.userId })),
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

const openView = Effect.fnUntraced(function* (engine: Engine, dates: DateDisplay, roleLabels?: Partial<Record<typeof Access.Role.Type, string>>) {
	const protocol = yield* engine.protocolAs(engine.actor);
	const runtime = yield* clientRuntime;
	const client = makeClient({ users: UsersPage.contract }, { protocol, runtime, url: "http://localhost/rpc" });
	engine.activity = Option.some(clientActivity(client));
	const view = yield* render(
		<UsersView
			{...dates}
			changeRole={client.Client.runtime.fn(client.api.users.changeRole.run)}
			deleteUser={client.api.users.delete}
			list={client.api.users.list.query}
			{...(roleLabels === undefined ? {} : { roleLabels })}
			roles={Access.Role.literals}
		/>,
	);
	engine.container = Option.some(view.container);
	yield* driverFor(engine, () => undefined).settle();
});

export const viewOpen = usersScreen.trait("screen", "the users view is open on its first page, set to British English and Berlin time", (engine) =>
	openView(engine, { locale: "en-GB", timeZone: "Europe/Berlin" }),
);

export const viewOpenWithRoleLabels = usersScreen.trait(
	"screen",
	"the users view is open with display names for the owner and auditor roles only",
	(engine) => openView(engine, { locale: "en-GB", timeZone: "Europe/Berlin" }, { auditor: "Read-only reviewer", owner: "Account owner" }),
);

export const aliceChoseUsername = usernameUsersScreen.trait("users", "alice signed up with the username AliceW; bob has none", (engine) =>
	engine.setUsername("alice", "AliceW"),
);

export function viewOpenInBrowserZone(timeZone: string) {
	return usersScreen.trait(
		"screen",
		`the users view is open in British English with no time zone of its own, in a browser whose time zone is ${timeZone}`,
		function* (engine) {
			yield* browserZone(timeZone);
			yield* openView(engine, { locale: "en-GB" });
		},
	);
}

export const onLastPage = usersScreen.trait("page", "the view has moved to the last page", (engine) => {
	const driver = driverFor(engine, () => undefined);
	return Effect.andThen(driver.click({ name: "Next users", role: "button" }), driver.settle());
});
