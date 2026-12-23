import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserTimeElement } from "#test/browserTime.ts";
import {
	adaChoseUsername,
	everyoneKeepsNotes,
	hasRole,
	officeHandsOver,
	pageOpen,
	peopleStory,
	renamedStory,
	signedInToo,
	usesTwoFactor,
} from "#test/peopleStory.ts";

const BERLIN = "Europe/Berlin";
const GUESTS = Array.from({ length: 17 }, (_, index) => `Guest${String(index + 1).padStart(2, "0")}`);

peopleStory.it(
	"Ada reads who has an account and makes Bob an auditor: her page shows it, Bob's next request is served, and the log names both",
	[pageOpen("Ada", "users")],
	function* ({ logged, picksRole, readsUsers, roles, seesPerson }) {
		yield* outcomes([
			["everyone's role", () => roles("Ada"), { Ada: "owner", Audrey: "auditor", Bob: "user", Otto: "operator" }],
			[
				"Bob",
				() => seesPerson("Ada", "Bob"),
				{
					controls: ["Role for bob@app.test", "Delete bob@app.test"],
					email: "bob@app.test",
					role: "user",
					signedUp: browserTimeElement("2026-10-20T12:34:56.000Z", BERLIN),
					username: "no username",
				},
			],
			["Bob's request before", () => readsUsers("Bob"), "forbidden"],
		]);

		yield* picksRole("Ada", "Bob", "auditor");

		yield* outcomes([
			["everyone's role after", () => roles("Ada"), { Ada: "owner", Audrey: "auditor", Bob: "auditor", Otto: "operator" }],
			["Bob's request after", () => readsUsers("Bob"), ["Ada", "Audrey", "Bob", "Otto"]],
			["the log", () => logged("User role changed"), [{ actor: "ada", person: "bob", role: "auditor" }]],
		]);
	},
);

peopleStory.it(
	"Audrey, an auditor, reads the users without any controls, and the server refuses the requests her page does not offer",
	[pageOpen("Audrey", "users")],
	function* ({ changesRoleDirectly, deletesDirectly, readsUsers, seesPerson }) {
		yield* outcomes([
			["Bob on her page", () => seesPerson("Audrey", "Bob"), expect.objectContaining({ controls: [], email: "bob@app.test", role: "user" })],
			["she makes herself owner", () => changesRoleDirectly("Audrey", "Audrey", "owner"), "forbidden"],
			["she deletes Bob", () => deletesDirectly("Audrey", "Bob"), "forbidden"],
			[
				"Ada gives Bob a role the app does not have",
				() => changesRoleDirectly("Ada", "Bob", "superuser"),
				"User role is not declared by the application",
			],
			["the users afterwards", () => readsUsers("Ada"), ["Ada", "Audrey", "Bob", "Otto"]],
			["Bob's own rights afterwards", () => readsUsers("Bob"), "forbidden"],
		]);
	},
);

peopleStory.it(
	"Bob, a delegate and the last who can assign roles, can neither step down nor be deleted by Ada, until he has made Audrey a delegate too",
	[hasRole("Bob", "delegate"), hasRole("Ada", "steward"), pageOpen("Bob", "users"), pageOpen("Ada", "users")],
	function* ({ alert, asksToDelete, confirms, picksRole, roles }) {
		yield* picksRole("Bob", "Bob", "user");
		yield* asksToDelete("Ada", "Bob");
		yield* confirms("Ada", "delete");

		yield* outcomes([
			[
				"Bob reads",
				() => alert("Bob"),
				"The last user who can assign roles cannot be removed. Assign another user permission to change roles first.",
			],
			["Ada reads", () => alert("Ada"), "The last user who can manage users cannot be deleted. Give another user the same role first."],
			["everyone's role", () => roles("Bob"), { Ada: "steward", Audrey: "auditor", Bob: "delegate", Otto: "operator" }],
		]);

		yield* picksRole("Bob", "Audrey", "delegate");
		yield* picksRole("Bob", "Bob", "auditor");

		expect(yield* roles("Bob")).toStrictEqual({ Ada: "steward", Audrey: "delegate", Bob: "auditor", Otto: "operator" });
	},
);

peopleStory.it(
	"Ada first cancels and then deletes Bob: his notes are erased, he is signed out, he leaves her page, and the log names both",
	[everyoneKeepsNotes, pageOpen("Ada", "users")],
	function* ({ asksToDelete, cancels, confirms, logged, names, noteOwners, question, readsUsers }) {
		yield* asksToDelete("Ada", "Bob");
		expect(yield* question("Ada")).toBe("Delete bob@app.test? Their data is erased and they are signed out everywhere.");
		yield* cancels("Ada");
		yield* outcomes([
			["the question", () => question("Ada"), "no question"],
			["people on the page", () => names("Ada"), ["Ada", "Audrey", "Bob", "Otto"]],
			["notes", () => noteOwners(), ["ada", "audrey", "bob", "otto"]],
			["Bob's request", () => readsUsers("Bob"), "forbidden"],
		]);

		yield* asksToDelete("Ada", "Bob");
		yield* confirms("Ada", "delete");

		yield* outcomes([
			["the question after", () => question("Ada"), "no question"],
			["people on the page after", () => names("Ada"), ["Ada", "Audrey", "Otto"]],
			["notes after", () => noteOwners(), ["ada", "audrey", "otto"]],
			["Bob's request after", () => readsUsers("Bob"), "unauthorized"],
			["the log", () => logged("User deleted"), [{ actor: "ada", person: "bob", role: undefined }]],
		]);
	},
);

peopleStory.it(
	"on a page that went stale, Ada is told that she may no longer do what it still offers, and later that Bob no longer exists",
	[pageOpen("Ada", "users")],
	function* ({ alert, asksToDelete, clicks, confirms, databaseMakes, databaseRemoves, names, picksRole }) {
		yield* databaseMakes("Ada", "auditor");
		yield* picksRole("Ada", "Otto", "user");
		expect(yield* alert("Ada")).toBe("Permission required to assign roles.");
		yield* asksToDelete("Ada", "Otto");
		yield* confirms("Ada", "delete");
		expect(yield* alert("Ada")).toBe("Permission required to delete users.");
		yield* clicks("Ada", "Cancel");
		yield* picksRole("Ada", "Otto", "user");
		expect(yield* alert("Ada")).toBe("Permission required to assign roles.");

		yield* databaseMakes("Ada", "owner");
		yield* databaseRemoves("Bob");
		yield* asksToDelete("Ada", "Bob");
		yield* confirms("Ada", "delete");
		expect(yield* alert("Ada")).toBe("This user no longer exists. Refresh users to see the current list.");

		yield* clicks("Ada", "Refresh users");
		expect(yield* names("Ada")).toStrictEqual(["Ada", "Audrey", "Otto"]);
	},
);

peopleStory.it(
	"when Ada deletes Bob, what two modules hand over runs first, so his notes are hers and his desk is cleared, and his row in a table that only the mounted sign-in knows goes too",
	[everyoneKeepsNotes, officeHandsOver("clears the desk"), usesTwoFactor("Ada", "Bob")],
	function* ({ clearedDesks, deletesDirectly, noteOwners, twoFactorOwners }) {
		yield* outcomes([
			["the two-factor rows before", twoFactorOwners, ["ada", "bob"]],
			["Ada deletes Bob", () => deletesDirectly("Ada", "Bob"), "deleted"],
			["the notes", noteOwners, ["ada", "ada", "audrey", "otto"]],
			["the cleared desks", clearedDesks, ["bob"]],
			["the two-factor rows", twoFactorOwners, ["ada"]],
		]);
	},
);

peopleStory.it(
	"when one of the hand-overs fails, Bob keeps his account and the notes that the other had already given away",
	[everyoneKeepsNotes, officeHandsOver("finds the desk locked")],
	function* ({ deletesDirectly, noteOwners, readsUsers }) {
		yield* outcomes([
			["Ada deletes Bob", () => deletesDirectly("Ada", "Bob"), "internal server error"],
			["the notes", noteOwners, ["ada", "audrey", "bob", "otto"]],
			["the users", () => readsUsers("Ada"), ["Ada", "Audrey", "Bob", "Otto"]],
		]);
	},
);

peopleStory.it(
	"Ada finds no way to delete her own account on the users page, and the direct request is refused",
	[pageOpen("Ada", "users")],
	function* ({ deletesDirectly, readsUsers, seesPerson }) {
		yield* outcomes([
			["her own row", () => seesPerson("Ada", "Ada"), expect.objectContaining({ controls: ["Role for ada@app.test"] })],
			["the direct request", () => deletesDirectly("Ada", "Ada"), "forbidden"],
			["the users afterwards", () => readsUsers("Ada"), ["Ada", "Audrey", "Bob", "Otto"]],
		]);
	},
);

peopleStory.it(
	"with twenty-one people, Ada turns to the page with the last one and back to the first twenty",
	[signedInToo(GUESTS), pageOpen("Ada", "users")],
	function* ({ clicks, names }) {
		const firstPage = yield* names("Ada");
		expect(firstPage).toStrictEqual(["Ada", "Audrey", "Bob", ...GUESTS]);

		yield* clicks("Ada", "Next users");
		expect(yield* names("Ada")).toStrictEqual(["Otto"]);

		yield* clicks("Ada", "Previous users");
		expect(yield* names("Ada")).toStrictEqual(firstPage);
	},
);

renamedStory.it(
	"in an app with its own user table, usernames and role names, Ada reads all three, changes a role and stays the last who can assign roles",
	[adaChoseUsername],
	function* ({ alert, opens, picksRole, roles, seesPerson }) {
		yield* opens("Ada", "users");
		yield* outcomes([
			["everyone's role", () => roles("Ada"), { Ada: "Account owner", Audrey: "Read-only reviewer", Bob: "user", Otto: "operator" }],
			[
				"Ada",
				() => seesPerson("Ada", "Ada"),
				{
					controls: ["Role for ada@app.test"],
					email: "ada@app.test",
					role: "Account owner",
					signedUp: browserTimeElement("2026-10-20T12:34:56.000Z", BERLIN),
					username: "Username: AdaW",
				},
			],
		]);

		yield* picksRole("Ada", "Bob", "auditor");
		yield* picksRole("Ada", "Ada", "admin");

		yield* outcomes([
			[
				"everyone's role after",
				() => roles("Ada"),
				{ Ada: "Account owner", Audrey: "Read-only reviewer", Bob: "Read-only reviewer", Otto: "operator" },
			],
			[
				"Ada reads",
				() => alert("Ada"),
				"The last user who can assign roles cannot be removed. Assign another user permission to change roles first.",
			],
		]);

		yield* opens("Audrey", "users");
		expect(yield* roles("Audrey")).toMatchObject({ Ada: "Account owner", Otto: "operator" });
	},
);

peopleStory.it(
	"Nora signs up while Ada has the users page open and appears on it, and the sessions page follows her signing out and in again",
	[pageOpen("Ada", "users")],
	function* ({ names, opens, signsIn, signsOut, signsUp, untilUpToDate }) {
		yield* signsUp("Nora");
		yield* untilUpToDate("Ada");
		expect(yield* names("Ada")).toContain("Nora");

		yield* opens("Ada", "sessions");
		yield* signsOut("Nora");
		yield* untilUpToDate("Ada");
		expect(yield* names("Ada")).not.toContain("Nora");

		yield* signsIn("Nora");
		yield* untilUpToDate("Ada");
		expect(yield* names("Ada")).toContain("Nora");
	},
);
