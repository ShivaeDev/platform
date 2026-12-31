import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const COMMENTS = "Somebody writes on your note";
const REMINDERS = "Reminders";
const TIPS = "Tips";

nativeShell.it(
	"on an iPhone, alice turns notifications on in the settings, chooses among the kinds that the app named, and finds her choice when she opens the app again",
	[installed("iOS", { login: "alice" })],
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
	"on Android, the phone's settings list every kind once alice allows notifications, and the app has a switch only for the kind that starts off",
	[installed("Android", { login: "alice" })],
	function* ({ choices, click, follow, kindsInSettings, opensPhoneSettings, personAnswers, settingsOpened, turns }) {
		yield* follow("Settings");
		yield* click("Turn on notifications");
		yield* personAnswers("allows");
		yield* turns(COMMENTS);
		yield* opensPhoneSettings();

		yield* outcomes([
			["choices", () => choices(), { [COMMENTS]: "true" }],
			["kinds in the phone's settings", () => kindsInSettings(), [COMMENTS, REMINDERS, TIPS]],
			["times the settings opened", () => settingsOpened(), 1],
		]);
	},
);

nativeShell.it(
	"an Android build that cannot open the phone's settings has a switch for every kind",
	[installed("Android", { login: "alice", notifications: "granted", opensSettings: false })],
	function* ({ choices, follow, kindsInSettings }) {
		yield* follow("Settings");
		yield* outcomes([
			["choices", () => choices(), { [COMMENTS]: "false", [REMINDERS]: "true", [TIPS]: "true" }],
			["kinds in the phone's settings", () => kindsInSettings(), []],
		]);
	},
);

nativeShell.it(
	"a phone that blocks notifications opens its settings instead of showing the kinds",
	[installed("iOS", { login: "alice", notifications: "denied" })],
	function* ({ choices, click, follow, offered, settingsOpened }) {
		yield* follow("Settings");
		yield* click("Allow notifications in the phone’s settings");
		yield* outcomes([
			["choices", () => choices(), {}],
			["offer", () => offered(), false],
			["times the settings opened", () => settingsOpened(), 1],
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
			["choices", () => choices(), { [COMMENTS]: "true" }],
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
		yield* outcomes([["choices", () => choices(), { [COMMENTS]: "false" }]]);
	},
);

nativeShell.it(
	"a phone still gets alice's news after a sign-out that failed",
	[installed("Android", { login: "alice", notifications: "granted" })],
	function* ({ click, heading, notifiedPhones, signOutFails }) {
		yield* Effect.scoped(Effect.andThen(signOutFails(), click("Sign out")));
		yield* outcomes([
			["heading", () => heading(), "Your notes"],
			["alice's phones", () => notifiedPhones("alice"), ["phone-token-1"]],
		]);
	},
);
