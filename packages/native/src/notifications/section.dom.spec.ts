import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hostCannotTellKinds } from "#test/shell/hostFaults.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const COMMENTS = "Somebody writes on your note";
const BLOCKED = "This phone blocks the app’s notifications. Allow them in the phone’s settings.";
const REMINDERS = "com.example.notes://reminders";

nativeShell.it(
	"what stands below a kind is named after it, and goes when alice turns the kind off",
	[installed("Android", { login: "alice", notifications: "granted" })],
	function* ({ choices, focused, groups, opensLink, turns }) {
		yield* opensLink(REMINDERS, "open");
		yield* outcomes([
			["choices", () => choices(), { [COMMENTS]: "false", Reminders: "true" }],
			["groups", () => groups(), [["Reminders", "At 8"]]],
		]);
		yield* turns("Reminders");
		yield* outcomes([
			["choices after", () => choices(), { [COMMENTS]: "false", Reminders: "false" }],
			["groups after", () => groups(), []],
			["focus", () => focused(), "Reminders"],
		]);
	},
);

nativeShell.it(
	"a time that alice set below one kind stays when another kind gets one",
	[installed("iOS", { login: "alice", notifications: "granted" })],
	function* ({ click, groups, opensLink }) {
		yield* opensLink(REMINDERS, "open");
		yield* click("At 8");
		yield* click("Tips at a time");
		yield* outcomes([
			[
				"groups",
				() => groups(),
				[
					["Reminders", "At 9"],
					["Tips", "At 8"],
				],
			],
		]);
	},
);

nativeShell.it(
	"alice's phone still gets her news after a new password",
	[installed("Android", { login: "alice", notifications: "granted" })],
	function* ({ click, follow, notifiedPhones }) {
		yield* follow("Settings");
		yield* click("New password");
		yield* outcomes([["alice's phones", () => notifiedPhones("alice"), ["phone-token-1"]]]);
	},
);

nativeShell.it(
	"the focus follows alice from a button that goes with its answer to what stands there or comes next",
	[installed("iOS", { login: "alice", opensSettings: false })],
	function* ({ click, focused, follow, personAnswers }) {
		yield* follow("Settings");
		yield* click("No thanks");
		yield* outcomes([["after her no to the offer", () => focused(), "Turn on notifications"]]);
		yield* click("Turn on notifications");
		yield* personAnswers("refuses");
		yield* outcomes([["after she refused the phone", () => focused(), BLOCKED]]);
	},
);

nativeShell.it(
	"on an iPhone the focus goes to the first kind once alice allowed notifications",
	[installed("iOS", { login: "alice" })],
	function* ({ click, focused, opensLink, personAnswers }) {
		yield* opensLink(REMINDERS, "open");
		yield* click("Turn on notifications");
		yield* personAnswers("allows");
		yield* outcomes([["focus", () => focused(), COMMENTS]]);
	},
);

nativeShell.it(
	"the settings say when the host cannot tell the kinds, and show them after another try",
	[installed("iOS", { login: "alice", notifications: "granted" })],
	function* ({ choices, click, follow }) {
		yield* Effect.scoped(
			Effect.gen(function* () {
				yield* hostCannotTellKinds;
				yield* follow("Settings");
				yield* outcomes([["choices at first", () => choices(), {}]]);
			}),
		);
		yield* click("Try again");
		yield* outcomes([["choices", () => choices(), { [COMMENTS]: "Off", Reminders: "With sound", Tips: "true" }]]);
	},
);

nativeShell.it(
	"the host forgets the phone when alice signs out, so nothing of hers arrives on it any more",
	[installed("Android", { login: "alice" })],
	function* ({ click, follow, notifiedPhones, personAnswers, sees }) {
		yield* follow("Settings");
		yield* click("Turn on notifications");
		yield* personAnswers("allows");
		yield* outcomes([["alice's phones", () => notifiedPhones("alice"), ["phone-token-1"]]]);
		yield* follow("Your notes");
		yield* click("Sign out");
		yield* sees("Sign in");
		yield* outcomes([["alice's phones after", () => notifiedPhones("alice"), []]]);
	},
);
