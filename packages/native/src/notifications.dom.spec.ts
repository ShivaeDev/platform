import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const COMMENTS = "Somebody writes on your note";
const REMINDERS = "Reminders";
const TIPS = "Tips";

nativeShell.it(
	"alice turns notifications on in the settings, chooses among the kinds that the app named, and finds her choice when she opens the app again",
	[installed("Android", { login: "alice" })],
	function* ({ click, closesAndReopens, follow, notifiedPhones, opensLink, personAnswers, choices, chooses, turns }) {
		yield* follow("Settings");
		yield* outcomes([["choices before", () => choices(), {}]]);

		yield* click("Turn on notifications");
		yield* personAnswers("allows");
		yield* outcomes([
			["choices", () => choices(), { [COMMENTS]: "Off", [REMINDERS]: "With sound", [TIPS]: "true" }],
			["alice's phones", () => notifiedPhones("alice"), ["phone-token-1"]],
		]);

		yield* chooses(REMINDERS, "Silent");
		yield* turns(TIPS);
		yield* closesAndReopens();
		yield* opensLink("com.example.notes://settings", "open");
		yield* outcomes([["choices after the start", () => choices(), { [COMMENTS]: "Off", [REMINDERS]: "Silent", [TIPS]: "false" }]]);
	},
);

nativeShell.it(
	"a phone that blocks notifications says where to allow them instead of showing the kinds",
	[installed("iOS", { login: "alice", notifications: "denied" })],
	function* ({ findsText, follow, offered, choices }) {
		yield* follow("Settings");
		yield* findsText(/phone blocks/u);
		yield* outcomes([
			["choices", () => choices(), {}],
			["offer", () => offered(), false],
		]);
	},
);

nativeShell.it(
	"an offered kind is on once alice accepts, and the app does not offer it again",
	[installed("Android", { login: "alice" })],
	function* ({ click, follow, offered, personAnswers, choices }) {
		yield* follow("Settings");
		yield* click("Yes, tell me");
		yield* personAnswers("allows");
		yield* outcomes([
			["choices", () => choices(), { [COMMENTS]: "With sound", [REMINDERS]: "With sound", [TIPS]: "true" }],
			["offer", () => offered(), false],
		]);
	},
);

nativeShell.it(
	"an offer that alice declines stays away, and the kind is as the app starts it when she turns notifications on later",
	[installed("Android", { login: "alice" })],
	function* ({ click, follow, offered, personAnswers, choices }) {
		yield* follow("Settings");
		yield* click("No thanks");
		yield* outcomes([["offer", () => offered(), false]]);

		yield* click("Turn on notifications");
		yield* personAnswers("allows");
		yield* outcomes([["choices", () => choices(), { [COMMENTS]: "Off", [REMINDERS]: "With sound", [TIPS]: "true" }]]);
	},
);
