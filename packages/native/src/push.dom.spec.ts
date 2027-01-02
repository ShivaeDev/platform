import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, onTheWeb, pushPhone } from "#test/push/story.ts";

const KEY = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=";
const OFF = "Notifications are off in the phone's settings";

for (const [system, registration] of [
	["Android", `android phone-token-1 ${KEY}`],
	["iOS", `ios phone-token-1 ${KEY} production`],
] as const) {
	pushPhone.it(
		`on ${system}, the app asks the person once, when it calls for it, and has the registration its server needs then and after a later start`,
		[installed(system)],
		function* ({ addresses, asksForReminders, finds, closesAndReopens, personAnswers, questions, says }) {
			yield* outcomes([
				["screen before", () => says(), "No notifications yet"],
				["questions before", () => questions(), []],
				["addresses before", () => addresses(), []],
			]);

			yield* asksForReminders();
			yield* personAnswers("allows");
			yield* finds(registration);

			yield* closesAndReopens();
			yield* finds(registration);
			expect(yield* questions()).toStrictEqual(["allows"]);
		},
	);
}

pushPhone.it("a person who refuses is known to have refused, and no address is made", [installed("Android")], function* (notes) {
	yield* notes.asksForReminders();
	yield* notes.personAnswers("refuses");

	yield* notes.finds(OFF);
	yield* outcomes([
		["addresses", () => notes.addresses(), []],
		["problem", () => notes.problem(), undefined],
	]);
});

pushPhone.it(
	"the app follows a new address and what the person changes in the phone's settings",
	[installed("Android", { permission: "granted" })],
	function* ({ finds, personSets, phoneChangesToken, says }) {
		yield* phoneChangesToken("phone-token-2");
		yield* finds(/phone-token-2/u);

		yield* personSets("denied");
		yield* finds(OFF);
		yield* phoneChangesToken("phone-token-3");
		expect(yield* says()).toBe(OFF);

		yield* personSets("granted");
		yield* finds(/phone-token-3/u);
	},
);

pushPhone.it(
	"on an iPhone, the app's server hears where a reminder can stand once iOS says it, and that it can no longer",
	[installed("iOS", { permission: "granted" })],
	function* ({ finds, phoneKnowsStarts }) {
		yield* finds(/production$/u);
		yield* phoneKnowsStarts("start-token-1");
		yield* finds(/production start-token-1$/u);

		yield* phoneKnowsStarts(null);
		yield* finds(/production stands nowhere$/u);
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

pushPhone.it(
	"the app and the host's error log hear that the phone gave no address",
	[installed("iOS", { refusal: "no connection" })],
	function* (notes) {
		yield* notes.asksForReminders();
		yield* notes.personAnswers("allows");

		yield* notes.finds("That did not work. Try again later.");
		yield* outcomes([
			["screen", () => notes.says(), "No notifications yet"],
			["error log", () => notes.received(), ["The phone got no address for notifications: no connection (ios build 1)"]],
		]);
	},
);

pushPhone.it(
	"a tap opens the notification's route, in the running app and when the app was closed",
	[installed("Android")],
	function* ({ path, tapsNotification }) {
		yield* tapsNotification("/notes/fern?tab=water", "open");
		expect(yield* path()).toBe("/notes/fern?tab=water");

		yield* tapsNotification("/notes/ivy", "closed");
		expect(yield* path()).toBe("/notes/ivy");
	},
);

pushPhone.it("on the web, the same screen offers no notifications and asking does nothing", [onTheWeb()], function* (notes) {
	yield* notes.asksForReminders();

	yield* outcomes([
		["screen", () => notes.says(), "No notifications here"],
		["problem", () => notes.problem(), undefined],
	]);
});
