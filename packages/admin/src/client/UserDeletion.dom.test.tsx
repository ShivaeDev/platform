import { expect } from "vitest";
import { expectNoReactWarnings } from "@shivaedev/test-story/client/adapters/react.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bobIsSteward, bobSignedIn, cannotAssignRoles, usersScreen, viewOpen } from "#test/usersScreen.tsx";

expectNoReactWarnings();

usersScreen.it(
	"alice deletes bob: his notes are erased, his signed-in session stops authenticating, he leaves the page and an audit line names alice and bob",
	[bobSignedIn, viewOpen],
	function* ({ authenticates, deleteControl, deleteUser, deletionLogs, noteOwners, shownNames }) {
		yield* outcomes([
			["alice's own delete control", () => deleteControl("alice"), "no delete control"],
			["bob's delete control", () => deleteControl("bob"), "enabled"],
			["bob's session", () => authenticates("bob"), "signed in"],
		]);

		yield* deleteUser("bob");

		yield* outcomes([
			["shown users", () => shownNames(), ["alice", "carol"]],
			["note owners", () => noteOwners(), ["alice", "carol"]],
			["bob's session", () => authenticates("bob"), "signed out"],
			["deletion log", () => deletionLogs(), [{ actor: "alice", user: "bob" }]],
		]);
	},
);

usersScreen.it(
	"alice opens the delete confirmation for bob, cancels it, and bob stays",
	[viewOpen],
	function* ({ cancelDeletion, deletionConfirmation, noteOwners, openDeletion, shownNames }) {
		yield* openDeletion("bob");

		expect(yield* deletionConfirmation()).toBe("Delete bob@app.test? Their data is erased and they are signed out everywhere.");

		yield* cancelDeletion();

		yield* outcomes([
			["confirmation", () => deletionConfirmation(), "no confirmation"],
			["shown users", () => shownNames(), ["alice", "bob", "carol"]],
			["note owners", () => noteOwners(), ["alice", "bob", "carol"]],
		]);
	},
);

usersScreen.it(
	"bob, a steward, cannot delete alice while she is the last user who can assign roles and reads why",
	[bobIsSteward, viewOpen],
	function* ({ alert, deleteUser, deletionLogs, noteOwners, refreshUsers, roleControl, shownNames }) {
		expect(yield* roleControl("alice")).toBe("no role control");

		yield* deleteUser("alice");

		expect(yield* alert()).toBe("The last user who can assign roles cannot be deleted. Assign another user permission to change roles first.");

		yield* refreshUsers();

		yield* outcomes([
			["shown users", () => shownNames(), ["alice", "bob", "carol"]],
			["note owners", () => noteOwners(), ["alice", "bob", "carol"]],
			["deletion log", () => deletionLogs(), []],
		]);
	},
);

usersScreen.it(
	"carol, who may not delete users, sees no delete controls and her direct delete request is forbidden",
	[cannotAssignRoles, viewOpen],
	function* ({ deleteControl, deleteFromAnotherClient, noteOwners }) {
		yield* outcomes([
			["bob's delete control", () => deleteControl("bob"), "no delete control"],
			["deleting bob directly", () => deleteFromAnotherClient("carol", "bob"), "Forbidden"],
			["note owners", () => noteOwners(), ["alice", "bob", "carol"]],
		]);
	},
);

usersScreen.it(
	"alice deletes bob after his account was already removed elsewhere and is told he no longer exists",
	[viewOpen],
	function* ({ alert, deletePastTheApp, deleteUser }) {
		yield* deletePastTheApp("bob");

		yield* deleteUser("bob");

		expect(yield* alert()).toBe("This user no longer exists. Refresh users to see the current list.");
	},
);

usersScreen.it(
	"alice's request to delete her own account through the users page is forbidden and her notes stay",
	[viewOpen],
	function* ({ deleteFromAnotherClient, noteOwners }) {
		yield* outcomes([
			["deleting alice", () => deleteFromAnotherClient("alice", "alice"), "Forbidden"],
			["note owners", () => noteOwners(), ["alice", "bob", "carol"]],
		]);
	},
);
