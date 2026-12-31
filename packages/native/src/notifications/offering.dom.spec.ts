import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hostKeepsNoChoices } from "#test/shell/hostFaults.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const COMMENTS = "Somebody writes on your note";
const SETTINGS = "com.example.notes://settings";

nativeShell.it(
	"an offer that alice accepts while the phone gets no address stays, and she accepts it again later",
	[installed("Android", { login: "alice" })],
	function* ({ choices, click, follow, getsNoAddress, offered, personAnswers }) {
		yield* follow("Settings");
		yield* getsNoAddress("offline");
		yield* click("Yes, tell me");
		yield* personAnswers("allows");
		const kept = yield* offered();
		yield* getsNoAddress("");
		yield* click("Yes, tell me");
		yield* outcomes([
			["the offer after the failure", kept, true],
			["the offer", () => offered(), false],
			["choices", () => choices(), { [COMMENTS]: "true" }],
		]);
	},
);

nativeShell.it(
	"an offer stays when the host cannot keep alice's yes, and works on the second try without another question",
	[installed("Android", { login: "alice" })],
	function* ({ choices, click, follow, offered, personAnswers, questions }) {
		yield* follow("Settings");
		const kept = yield* Effect.scoped(
			Effect.gen(function* () {
				yield* hostKeepsNoChoices;
				yield* click("Yes, tell me");
				yield* personAnswers("allows");
				return yield* offered();
			}),
		);
		yield* click("Yes, tell me");
		yield* outcomes([
			["the offer after the failure", kept, true],
			["choices", () => choices(), { [COMMENTS]: "true" }],
			["questions", () => questions(), ["allows"]],
		]);
	},
);

nativeShell.it(
	"a kind that alice accepted before she refused the phone is on once she allows it in the phone's settings",
	[installed("iOS", { login: "alice" })],
	function* ({ choices, click, follow, notifiedPhones, offered, personAnswers, phoneNow }) {
		yield* follow("Settings");
		yield* click("Yes, tell me");
		yield* personAnswers("refuses");
		const after = yield* offered();
		yield* phoneNow("granted");
		yield* outcomes([
			["the offer after her no", after, false],
			["choices", () => choices(), { [COMMENTS]: "With sound", "Reminders": "With sound", "Tips": "true" }],
			["alice's phones", () => notifiedPhones("alice"), ["phone-token-1"]],
		]);
	},
);

nativeShell.it(
	"a new phone offers what alice accepted on her old one",
	[installed("Android", { login: "alice" })],
	function* ({ click, follow, offered, personAnswers, phoneNow }) {
		yield* follow("Settings");
		yield* click("Yes, tell me");
		yield* personAnswers("allows");
		yield* phoneNow("unasked");
		yield* outcomes([["offer", () => offered(), true]]);
	},
);

nativeShell.it(
	"what alice declined stays away from her on this phone, and bob has an answer of his own when he signs in on it",
	[installed("Android", { account: "bob", login: "alice" })],
	function* ({ click, closesAndReopens, follow, offered, opensLink, signsIn }) {
		yield* follow("Settings");
		yield* click("No thanks");
		yield* closesAndReopens();
		yield* opensLink(SETTINGS, "open");
		const alice = yield* offered();
		yield* follow("Your notes");
		yield* click("Sign out");
		yield* signsIn("bob");
		yield* opensLink(SETTINGS, "open");
		const bob = yield* offered();
		yield* click("No thanks");
		yield* follow("Your notes");
		yield* click("Sign out");
		yield* signsIn("alice");
		yield* opensLink(SETTINGS, "open");
		yield* outcomes([
			["offered to alice", alice, false],
			["offered to bob", bob, true],
			["offered to alice after bob's no", () => offered(), false],
		]);
	},
);
