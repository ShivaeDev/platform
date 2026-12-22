import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, onTheWeb, pushPhone } from "#test/push/story.tsx";

const KEY = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=";

const SYSTEMS = [
	["Android", `android phone-token-1 ${KEY}`],
	["iOS", `ios phone-token-1 ${KEY} production`],
] as const;

for (const [system, registration] of SYSTEMS) {
	pushPhone.it(
		`on ${system}, the app asks the person only when it calls for it, and then has the registration its server needs`,
		[installed(system)],
		function* ({ addresses, asksForReminders, finds, personAnswers, questions, says }) {
			yield* outcomes([
				["screen before", () => says(), "No notifications yet"],
				["questions before", () => questions(), []],
				["addresses before", () => addresses(), []],
			]);

			yield* asksForReminders();
			yield* personAnswers("allows");

			yield* finds(registration);
			expect(yield* questions()).toStrictEqual(["allows"]);
		},
	);
}

pushPhone.it("a person who refuses is known to have refused, and no address is made", [installed("Android")], function* (notes) {
	yield* notes.asksForReminders();
	yield* notes.personAnswers("refuses");

	yield* notes.finds("Notifications are off in the phone's settings");
	yield* outcomes([
		["addresses", () => notes.addresses(), []],
		["problem", () => notes.problem(), ""],
	]);
});

pushPhone.it("a later start has the registration again without asking", [installed("iOS", { permission: "granted" })], function* (notes) {
	yield* notes.opensAgain();

	yield* notes.finds(/phone-token-1/u);
	expect(yield* notes.questions()).toStrictEqual([]);
});

pushPhone.it("an address that changes while the app runs reaches the app", [installed("Android", { permission: "granted" })], function* (notes) {
	yield* notes.phoneChangesToken("phone-token-2");

	yield* notes.finds(/phone-token-2/u);
});

pushPhone.it(
	"the app follows what the person changes in the phone's settings",
	[installed("Android", { permission: "granted" })],
	function* ({ finds, personSets, phoneChangesToken, says }) {
		yield* personSets("denied");
		yield* finds("Notifications are off in the phone's settings");
		yield* phoneChangesToken("phone-token-2");
		expect(yield* says()).toBe("Notifications are off in the phone's settings");

		yield* personSets("granted");

		yield* finds(/phone-token-2/u);
	},
);

pushPhone.it(
	"an older Android that lets every app send still waits until the app asks",
	[installed("Android", { asksPerson: false })],
	function* ({ addresses, asksForReminders, finds, says }) {
		yield* outcomes([
			["screen before", () => says(), "No notifications yet"],
			["addresses before", () => addresses(), []],
		]);

		yield* asksForReminders();

		yield* finds(/phone-token-1/u);
	},
);

pushPhone.it("the app hears that the phone gave it no address", [installed("iOS", { refusal: "no connection" })], function* (notes) {
	yield* notes.asksForReminders();
	yield* notes.personAnswers("allows");

	yield* notes.finds("That did not work");
	expect(yield* notes.says()).toBe("No notifications yet");
});

pushPhone.it("a tap opens the notification's route in the running app", [installed("Android")], function* ({ path, tapsNotification }) {
	yield* tapsNotification("/notes/fern?tab=water");

	expect(yield* path()).toBe("/notes/fern?tab=water");
});

for (const system of ["Android", "iOS"] as const) {
	pushPhone.it(`on ${system}, a tap opens the notification's route when the app was closed`, [installed(system)], function* ({ opensAgain, path }) {
		yield* opensAgain("/notes/fern");

		expect(yield* path()).toBe("/notes/fern");
	});
}

pushPhone.it("on the web, the same screen offers no notifications and asking does nothing", [onTheWeb()], function* (notes) {
	yield* notes.asksForReminders();

	yield* outcomes([
		["screen", () => notes.says(), "No notifications here"],
		["problem", () => notes.problem(), ""],
	]);
});
