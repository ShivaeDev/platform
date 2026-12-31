import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hostCannotTellKinds } from "#test/shell/hostFaults.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const CONVERSATION = "com.example.notes://conversation";
const SETTINGS = "com.example.notes://settings";

nativeShell.it(
	"a conversation lets the phone ask once, and alice's yes counts although she left the page meanwhile",
	[installed("Android", { login: "alice" })],
	function* ({ findsText, notifiedPhones, opensLink, personAnswers, questions }) {
		yield* opensLink(CONVERSATION, "open");
		yield* findsText("Notifications: Off");
		yield* opensLink(SETTINGS, "open");
		yield* personAnswers("allows");
		yield* opensLink(CONVERSATION, "open");
		yield* findsText("Notifications: On");
		yield* outcomes([
			["alice's phones", () => notifiedPhones("alice"), ["phone-token-1"]],
			["questions", () => questions(), ["allows"]],
		]);
	},
);

nativeShell.it(
	"a conversation says nothing when the phone gets no address, because alice pressed nothing",
	[installed("Android", { login: "alice" })],
	function* ({ getsNoAddress, notices, opensLink, personAnswers }) {
		yield* getsNoAddress("offline");
		yield* opensLink(CONVERSATION, "open");
		yield* personAnswers("allows");
		yield* outcomes([["notices", () => notices(), ""]]);
	},
);

nativeShell.it(
	"a conversation asks on a new phone, but not about a kind that alice turned off",
	[installed("iOS", { login: "alice", notifications: "granted" })],
	function* ({ chooses, opensLink, phoneNow, questions }) {
		yield* opensLink(SETTINGS, "open");
		yield* chooses("Reminders", "Off");
		yield* phoneNow("unasked");
		yield* opensLink(CONVERSATION, "open");
		const off = yield* questions();
		yield* phoneNow("granted");
		yield* opensLink(SETTINGS, "open");
		yield* chooses("Reminders", "Silent");
		yield* phoneNow("unasked");
		yield* opensLink(CONVERSATION, "open");
		yield* outcomes([
			["questions while the kind was off", off, []],
			["questions once it was silent", () => questions(), ["waits"]],
		]);
	},
);

nativeShell.it(
	"what the phone allows is the answer while the host cannot tell the kinds",
	[installed("Android", { login: "alice", notifications: "granted" })],
	function* ({ findsText, opensLink }) {
		yield* Effect.scoped(
			Effect.gen(function* () {
				yield* hostCannotTellKinds;
				yield* opensLink(CONVERSATION, "open");
				yield* findsText("Notifications: On");
			}),
		);
	},
);
