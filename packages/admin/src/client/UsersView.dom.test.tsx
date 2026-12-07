import { expect } from "vitest";
import { expectNoReactWarnings } from "@shivaedev/test-story/client/adapters/react.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	aliceChoseUsername,
	bobCanAssignRoles,
	cannotAssignRoles,
	mappedUsersScreen,
	onLastPage,
	twentyOneUsers,
	usernameUsersScreen,
	usersScreen,
	viewOpen,
	viewOpenInBrowserZone,
	viewOpenWithRoleLabels,
} from "#test/usersScreen.tsx";

expectNoReactWarnings();

const alice = {
	email: "alice@app.test",
	name: "alice",
	role: "owner",
	signedUp: "20 Oct 2026, 14:34:56 CEST",
	signedUpDateTime: "2026-10-20T12:34:56.000Z",
};
const bob = { ...alice, email: "bob@app.test", name: "bob", role: "user" };
const carol = { ...alice, email: "carol@app.test", name: "carol", role: "auditor" };
const firstPage = [
	"alice",
	"bob",
	"carol",
	"d01",
	"d02",
	"d03",
	"d04",
	"d05",
	"d06",
	"d07",
	"d08",
	"d09",
	"d10",
	"d11",
	"d12",
	"d13",
	"d14",
	"d15",
	"d16",
	"d17",
];

for (const [screen, mapping] of [
	[usersScreen, "default"],
	[mappedUsersScreen, "custom"],
] as const) {
	screen.it(
		`carol opens the ${mapping} users page and reads names, emails, roles and sign-up times in the view's locale and time zone over their UTC instants, without role controls`,
		[cannotAssignRoles, viewOpen],
		function* ({ roleControl, shownUsers }) {
			yield* outcomes([
				["alice's role control", () => roleControl("alice"), "no role control"],
				["shown users", () => shownUsers(), [alice, bob, carol]],
			]);
		},
	);

	screen.it(
		`the ${mapping} users page moves from twenty users to the twenty-first user, where next users is disabled`,
		[twentyOneUsers, viewOpen],
		function* ({ nextUsers, nextUsersButton, shownNames }) {
			expect(yield* shownNames()).toStrictEqual(firstPage);

			yield* nextUsers();

			yield* outcomes([
				["next users", () => nextUsersButton(), "disabled"],
				["shown users", () => shownNames(), ["d18"]],
			]);
		},
	);

	screen.it(
		`the ${mapping} users page returns from the last page to the first twenty users`,
		[twentyOneUsers, viewOpen, onLastPage],
		function* ({ previousUsers, shownNames }) {
			expect(yield* shownNames()).toStrictEqual(["d18"]);

			yield* previousUsers();

			expect(yield* shownNames()).toStrictEqual(firstPage);
		},
	);
}

usersScreen.it(
	"a users view given no time zone shows alice's sign-up time in the browser's zone and keeps the UTC instant in the time element",
	[viewOpenInBrowserZone("Asia/Tokyo")],
	function* ({ shownUsers }) {
		const [first] = yield* shownUsers();

		expect(first).toStrictEqual({ ...alice, signedUp: "20 Oct 2026, 21:34:56 GMT+9" });
	},
);

usersScreen.it(
	"alice makes bob an auditor and sees his saved role with the role control enabled again",
	[viewOpen],
	function* ({ chooseRole, roleControl, shownUsers }) {
		expect(yield* shownUsers()).toStrictEqual([alice, bob, carol]);

		yield* chooseRole("bob", "auditor");

		yield* outcomes([
			["bob's role control", () => roleControl("bob"), "enabled"],
			["shown users", () => shownUsers(), [alice, { ...bob, role: "auditor" }, carol]],
		]);
	},
);

usersScreen.it(
	"alice's refreshed users view shows dave, who registered after it opened",
	[viewOpen],
	function* ({ refreshUsers, registerPastTheApp, shownNames }) {
		expect(yield* shownNames()).toStrictEqual(["alice", "bob", "carol"]);
		yield* registerPastTheApp("dave");

		yield* refreshUsers();

		expect(yield* shownNames()).toStrictEqual(["alice", "bob", "carol", "dave"]);
	},
);

usersScreen.it(
	"alice cannot remove herself as the last role assigner and sees the reason while remaining owner",
	[viewOpen],
	function* ({ alert, chooseRole, refreshUsers, shownRole }) {
		expect(yield* shownRole("alice")).toBe("owner");

		yield* chooseRole("alice", "admin");

		expect(yield* alert()).toBe("The last user who can assign roles cannot be removed. Assign another user permission to change roles first.");

		yield* refreshUsers();

		expect(yield* shownRole("alice")).toBe("owner");
	},
);

usersScreen.it(
	"after bob revokes alice's assignment permission, her stale role control is forbidden to make bob an owner and he stays a delegate",
	[bobCanAssignRoles, viewOpen],
	function* ({ alert, assignFromAnotherClient, chooseRole, refreshUsers, roleControl, shownRole }) {
		yield* outcomes([
			["bob's role control", () => roleControl("bob"), "enabled"],
			["bob's role", () => shownRole("bob"), "delegate"],
		]);
		yield* assignFromAnotherClient("bob", "alice", "auditor");

		yield* chooseRole("bob", "owner");

		expect(yield* alert()).toBe("Permission required to assign roles.");

		yield* refreshUsers();

		expect(yield* shownRole("bob")).toBe("delegate");
	},
);

usernameUsersScreen.it(
	"in an app with usernames, the users page shows alice's chosen username under her name and none for bob",
	[aliceChoseUsername, viewOpen],
	function* ({ shownNames, shownUsername }) {
		yield* outcomes([
			["shown names", () => shownNames(), ["alice", "bob", "carol"]],
			["alice's username", () => shownUsername("alice"), "Username: AliceW"],
			["bob's username", () => shownUsername("bob"), "no username"],
		]);
	},
);

usersScreen.it(
	"alice's role select shows the app's role names, and a role without one shows its key",
	[viewOpenWithRoleLabels],
	function* ({ chooseRole, shownRole, shownRoleLabel }) {
		yield* outcomes([
			["alice's role", () => shownRoleLabel("alice"), "Account owner"],
			["bob's role", () => shownRoleLabel("bob"), "user"],
		]);

		yield* chooseRole("bob", "auditor");

		yield* outcomes([
			["bob's saved role", () => shownRole("bob"), "auditor"],
			["bob's role name", () => shownRoleLabel("bob"), "Read-only reviewer"],
		]);
	},
);

usersScreen.it(
	"carol, who cannot assign roles, reads the app's role names as text",
	[cannotAssignRoles, viewOpenWithRoleLabels],
	function* ({ roleControl, shownRoleLabel }) {
		yield* outcomes([
			["alice's role control", () => roleControl("alice"), "no role control"],
			["alice's role", () => shownRoleLabel("alice"), "Account owner"],
			["bob's role", () => shownRoleLabel("bob"), "user"],
		]);
	},
);
