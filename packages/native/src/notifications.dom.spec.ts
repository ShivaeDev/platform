import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const COMMENTS = "Somebody writes on your note";
const REMINDERS = "Reminders";

nativeShell.it(
	"alice turns notifications on in the settings, chooses among the kinds that the app named, and finds her choice when she opens the app again",
	[installed("Android", { login: "alice" })],
	function* ({ click, closesAndReopens, follow, notifiedPhones, opensLink, personAnswers, switches, turns }) {
		yield* follow("Settings");
		yield* outcomes([["switches before", () => switches(), {}]]);

		yield* click("Turn on notifications");
		yield* personAnswers("allows");
		yield* outcomes([
			["switches", () => switches(), { [COMMENTS]: "false", [REMINDERS]: "true" }],
			["alice's phones", () => notifiedPhones("alice"), ["phone-token-1"]],
		]);

		yield* turns(REMINDERS);
		yield* closesAndReopens();
		yield* opensLink("com.example.notes://settings", "open");
		yield* outcomes([["switches after the start", () => switches(), { [COMMENTS]: "false", [REMINDERS]: "false" }]]);
	},
);

nativeShell.it(
	"a phone that blocks notifications says where to allow them instead of showing switches",
	[installed("iOS", { login: "alice", notifications: "denied" })],
	function* ({ findsText, follow, offered, switches }) {
		yield* follow("Settings");
		yield* findsText(/phone blocks/u);
		yield* outcomes([
			["switches", () => switches(), {}],
			["offer", () => offered(), false],
		]);
	},
);

nativeShell.it(
	"an offered kind is on once alice accepts, and the app does not offer it again",
	[installed("Android", { login: "alice" })],
	function* ({ click, follow, offered, personAnswers, switches }) {
		yield* follow("Settings");
		yield* click("Yes, tell me");
		yield* personAnswers("allows");
		yield* outcomes([
			["switches", () => switches(), { [COMMENTS]: "true", [REMINDERS]: "true" }],
			["offer", () => offered(), false],
		]);
	},
);

nativeShell.it(
	"an offer that alice declines stays away, and the kind is as the app starts it when she turns notifications on later",
	[installed("Android", { login: "alice" })],
	function* ({ click, follow, offered, personAnswers, switches }) {
		yield* follow("Settings");
		yield* click("No thanks");
		yield* outcomes([["offer", () => offered(), false]]);

		yield* click("Turn on notifications");
		yield* personAnswers("allows");
		yield* outcomes([["switches", () => switches(), { [COMMENTS]: "false", [REMINDERS]: "true" }]]);
	},
);
