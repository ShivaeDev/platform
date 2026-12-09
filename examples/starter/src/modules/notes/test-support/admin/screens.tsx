import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { DateTime, Effect } from "effect";
import { isClientIdle } from "@shivaedev/contract/clientActivity.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { betterAuthUserDirectory } from "@shivaedev/identity/server/better-auth/userDirectory.ts";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { AppAccess } from "#AppAccess.ts";
import { foundation } from "#admin/foundation.ts";
import { openScreen } from "#modules/notes/test-support/admin/openScreen.tsx";
import { notesHttp } from "#modules/notes/test-support/http.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { type ScreenSurface, screenView } from "#test-support/screenState.ts";
import { settleScreen } from "#test-support/settleScreen.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

type Account = Effect.Success<ReturnType<typeof mintUser>>;
export interface AdminScreen extends ScreenSurface {
	readonly accounts: Map<string, Account>;
	readonly host: Effect.Success<ReturnType<typeof startHost>>;
}

export const adminScreens = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create(): Generator<ReturnType<typeof startHost>, AdminScreen, never> {
		return { accounts: new Map(), host: yield* startHost(), view: undefined };
	},
	inspect: (engine) => ({ accounts: [...engine.accounts.keys()], baseUrl: engine.host.baseUrl, text: engine.view?.container.textContent }),
	layer: postgres,
	name: "admin screen",
	runIf: testDatabase,
	stages: ["accounts", "notes", "screen"],
	verbs: (engine, story) => {
		const ui = uiScreenVerbs(engine, story.tell);
		const controls = screenDriver({ act: reactAct, root: () => screenView(engine).container, tell: story.tell });
		function container() {
			return screenView(engine).container;
		}
		function userRow(name: string) {
			const found = [...container().querySelectorAll("tbody tr")].find((row) =>
				row.querySelectorAll("td")[1]?.textContent.includes(`${name}@app.test`),
			);
			if (found === undefined) {
				throw new Error(`No Users row for ${name}`);
			}
			return found;
		}
		return {
			alert: () => Effect.sync(() => container().querySelector('[role="alert"]')?.textContent ?? "no alert"),
			assignsRole: Effect.fn("AdminScreen.assignsRole")(function* (actor: string, target: string, role: typeof AppAccess.Role.Type) {
				story.tell(`${actor} assigns ${target} the ${role} role from another client`);
				const client = makeClient(
					{ users: foundation.UsersPage.contract },
					{
						headers: { cookie: engine.accounts.get(actor)?.headers.get("cookie") ?? "", origin: engine.host.origin },
						url: `${engine.host.baseUrl}/rpc`,
						webSocketConstructor: layerWebSocketConstructor,
					},
				);
				yield* (yield* client.client)["admin.users.changeRole"]({ role, userId: engine.accounts.get(target)?.user.id ?? "missing" });
			}),
			choosesRole: (name: string, role: string) => Effect.andThen(controls.select({ label: `Role for ${name}@app.test` }, role), ui.settle()),
			heading: ui.heading,
			noteStatistics: () =>
				Effect.sync(() =>
					Object.fromEntries([...container().querySelectorAll("dl dt")].map((term) => [term.textContent, term.nextElementSibling?.textContent])),
				),
			opensNoteStatistics: () => Effect.andThen(ui.clickControl({ name: "Note statistics", role: "link" }), ui.settle()),
			queueFilter: () => Effect.sync(() => controls.selection({ label: "Queue" }).options.map(({ value }) => value)),
			refreshesUsers: () =>
				Effect.andThen(ui.clickControl({ name: "Refresh users", role: "button" }), settleScreen(engine, story.tell, isClientIdle)),
			roleControl: (name: string) => Effect.sync(() => (userRow(name).querySelector("select") === null ? "not offered" : "offered")),
			roleSetPastTheApp: Effect.fn("AdminScreen.roleSetPastTheApp")(function* (name: string, role: typeof AppAccess.Role.Type) {
				story.tell(`${name}'s role is set to ${role} through a user directory outside the app host, so no live update announces it`);
				const account = engine.accounts.get(name);
				if (account === undefined) {
					return yield* Effect.die(`No account for ${name}`);
				}
				const assign = Effect.gen(function* () {
					yield* (yield* UserDirectory).assignRole(account.user.id, role);
				});
				yield* assign.pipe(Effect.provide(betterAuthUserDirectory(AppAuth)));
			}),
			settle: ui.settle,
			shown: ui.shown,
			shownRole: (name: string) =>
				Effect.sync(() => userRow(name).querySelector("select")?.value ?? userRow(name).querySelectorAll("td")[2]?.querySelector("div")?.textContent),
			shownUsers: () =>
				Effect.sync(() =>
					[...container().querySelectorAll("tbody tr")]
						.map((row) => row.querySelectorAll("td")[1]?.querySelector("div")?.textContent ?? "no email")
						.sort((left, right) => left.localeCompare(right)),
				),
		};
	},
});

export function adminScreen(path = "/admin/jobs", role: typeof AppAccess.Role.Type = "admin") {
	return adminScreens.trait("screen", `alice, signed in as ${role}, opens ${path} on the real app host`, function* (engine) {
		yield* openScreen(engine, path, role);
	});
}

export function adminScreenAccount(name: string, role: typeof AppAccess.Role.Type = "user") {
	return adminScreens.trait("accounts", `${name} has a signed-in ${role} account`, function* (engine) {
		engine.accounts.set(name, yield* mintUser(AppAuth, engine.host, name, { role }));
	});
}

export const pendingNote = adminScreens.trait("notes", "bob creates a note whose word count is pending", function* (engine) {
	const bob = yield* mintUser(AppAuth, engine.host, "bob");
	const client = yield* notesHttp(engine.host.baseUrl, bob.headers.get("cookie") ?? "", engine.host.origin);
	yield* client["notes.create"]({ title: "A note awaiting word count" });
});
