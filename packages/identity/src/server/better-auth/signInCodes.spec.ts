import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_PAGE, mailsCodes } from "#test/app/emailTraits.ts";
import { googleAnswers } from "#test/app/googleTraits.ts";
import { guestsMayTry } from "#test/app/guestTraits.ts";
import { notesAndProjects } from "#test/app/ownedDataTraits.ts";
import { proxyNamesVisitors } from "#test/app/signInTraits.ts";
import { app, guestApp, passwordMember } from "#test/app/story.ts";

const WRONG = "CODE_WRONG";
const OVER = "CODE_OVER";
const SIGN_IN = `${APP_PAGE}/sign-in?from=email`;

app.it(
	"alice is new: she gets a code, says her name once the code is right, and is in with a confirmed address",
	[mailsCodes()],
	function* ({ asksForCode, codeOf, codesInDatabase, codesSentTo, diagnosticMentions, hostStops, sees, usesCode }) {
		yield* asksForCode("alice");
		yield* outcomes([
			[
				"what the database keeps of her code",
				() => codesInDatabase(),
				[{ identifier: expect.any(String), value: expect.not.stringContaining(codeOf("alice")) }],
			],
			["the code", () => usesCode("alice"), "NAME_NEEDED"],
			["an empty name", () => usesCode("alice", { calls: " " }), "VALIDATION_ERROR"],
			["her name", () => usesCode("alice", { calls: "Alice" }), "a new account for Alice"],
			["what the app sees", () => sees({ cookie: "alice" }), { user: { email: "alice@example.test", emailVerified: true } }],
			["the same code again", () => usesCode("alice", { calls: "Alice" }), OVER],
			["mails", () => codesSentTo("alice"), 1],
		]);
		yield* hostStops();
		yield* outcomes([["where her code stands in logs and traces", () => diagnosticMentions(codeOf("alice")), []]]);
	},
);

app.it(
	"a code works in the browser that asked for it and nowhere else, and what a stranger asks and tries does not end it",
	[mailsCodes(), passwordMember("alice")],
	function* ({ asksForCode, codeOf, usesCode, wrongCode }) {
		yield* asksForCode("alice");
		const [code, guess] = [codeOf("alice"), wrongCode("alice")];
		yield* outcomes([
			["a stranger with her code", () => usesCode("alice", { from: "the stranger's" }), OVER],
			["a stranger asks too", () => asksForCode("alice", "the stranger's"), "accepted"],
			["and guesses", () => usesCode("alice", { code: guess, from: "the stranger's" }), WRONG],
			["alice", () => usesCode("alice", { code }), "alice's account"],
		]);
	},
);

app.it(
	"a stranger with a right code for their own address gets into no other account, and no other website asks for a code or signs a visitor in",
	[mailsCodes(), passwordMember("alice")],
	function* ({ asksForCode, codeOf, usesCode }) {
		yield* asksForCode("mallory");
		const code = codeOf("mallory");
		yield* outcomes([
			["their code with alice's address", () => usesCode("alice", { code }), WRONG],
			["another website asks", () => asksForCode("alice", "the stranger's website"), "INVALID_ORIGIN"],
			["and signs a visitor in", () => usesCode("mallory", { code, from: "the stranger's website" }), "INVALID_ORIGIN"],
			["mallory", () => usesCode("mallory", { calls: "Mallory", code }), "a new account for Mallory"],
		]);
	},
);

app.it(
	"tries that come at once are counted one by one, and a right one among them gets in, once",
	[mailsCodes(), passwordMember("alice")],
	function* ({ asksForCode, codeOf, usesCode, wrongCode }) {
		function atOnce(...codes: readonly string[]) {
			return Effect.forEach(codes, (code) => usesCode("alice", { code }), { concurrency: "unbounded" });
		}
		yield* asksForCode("alice");
		const wrong = wrongCode("alice");
		const guesses = yield* atOnce(wrong, wrong, wrong, wrong, wrong, wrong);
		expect(guesses.toSorted()).toStrictEqual([OVER, OVER, OVER, OVER, WRONG, WRONG]);

		yield* asksForCode("alice");
		const right = codeOf("alice");
		expect((yield* atOnce(wrong, right, wrongCode("alice"), right)).toSorted()).toStrictEqual([OVER, WRONG, WRONG, "alice's account"]);
	},
);

app.it(
	"a code ends with the third wrong try, after ten minutes, and when a newer one is sent",
	[mailsCodes(), passwordMember("alice")],
	function* ({ asksForCode, codeOf, codesInDatabase, sweeps, timePasses, usesCode, wrongCode }) {
		yield* asksForCode("alice");
		const code = wrongCode("alice");
		yield* outcomes([
			["wrong", () => usesCode("alice", { code }), WRONG],
			["wrong again", () => usesCode("alice", { code }), WRONG],
			["and again", () => usesCode("alice", { code }), OVER],
			["then the right one", () => usesCode("alice"), OVER],
		]);

		yield* asksForCode("alice");
		yield* timePasses("601 seconds");
		yield* outcomes([["too late", () => usesCode("alice"), OVER]]);
		yield* sweeps();
		yield* outcomes([["what the worker's sweep leaves of them", () => codesInDatabase(), []]]);

		yield* asksForCode("alice");
		const older = codeOf("alice");
		yield* asksForCode("alice");
		yield* outcomes([["the older one", () => usesCode("alice", { code: older }), WRONG]]);
		yield* timePasses("9 minutes");
		yield* outcomes([["the newest, nine minutes later", () => usesCode("alice"), "alice's account"]]);
	},
);

app.it(
	"where nobody signs up, a stranger cannot tell alice, who has an account, from bob, who has none",
	[mailsCodes({ signUp: false }), passwordMember("alice")],
	function* ({ asksForCode, codesSentTo, timePasses, usesCode, wrongCode }) {
		const answers: string[][] = [];
		for (const name of ["alice", "bob"]) {
			const own: string[] = [];
			const code = wrongCode(name);
			own.push(yield* usesCode(name, { code }), yield* asksForCode(name));
			for (const calls of [undefined, "Bob", undefined, "Bob"]) {
				own.push(yield* usesCode(name, { code, ...(calls !== undefined && { calls }) }));
			}
			yield* asksForCode(name);
			yield* timePasses("601 seconds");
			own.push(yield* usesCode(name, { code }));
			answers.push(own);
		}
		const same = [OVER, "accepted", WRONG, WRONG, OVER, OVER, OVER];
		expect(answers).toStrictEqual([same, same]);
		expect([codesSentTo("alice"), codesSentTo("bob")]).toStrictEqual([2, 0]);
	},
);

app.it(
	"a stranger asks for codes all day: after ten their network gets none, alice still gets hers, and after thirty only where she has been before or opens the link that came with the last one",
	[mailsCodes(), proxyNamesVisitors, passwordMember("alice")],
	function* ({ asksForCode, codesSentTo, linksForMoreCodes, opensLinkForMoreCodes, timePasses, usesCode }) {
		function asks(times: number, name: string, from: Parameters<typeof asksForCode>[1]) {
			return Effect.map(Effect.replicateEffect(asksForCode(name, from), times), (answers) => answers.at(-1));
		}
		yield* outcomes([
			["ten", () => asks(10, "alice", "the stranger's"), "accepted"],
			["one more", () => asksForCode("alice", "the stranger's"), "TOO_MANY_CODES"],
			["alice herself", () => asksForCode("alice"), "accepted"],
			["her code", () => usesCode("alice"), "alice's account"],
			["ten for bob, who has no account", () => asks(10, "bob", "the stranger's"), "accepted"],
			["one more for bob", () => asksForCode("bob", "the stranger's"), "TOO_MANY_CODES"],
			["from two other networks", () => Effect.andThen(asks(9, "alice", "her train"), asks(10, "alice", "her phone")), "accepted"],
			["from a fourth", () => asksForCode("alice", "her office"), "TOO_MANY_CODES"],
			["mails to alice", () => codesSentTo("alice"), 30],
			["links to alice", () => linksForMoreCodes("alice"), 1],
			["her link, opened in her office", () => opensLinkForMoreCodes("alice", "her office"), { session: false, status: 302, to: SIGN_IN }],
			["her office now", () => asksForCode("alice", "her office"), "accepted"],
			["her code there", () => usesCode("alice", { from: "her office" }), "alice's account"],
			["bob's link, opened by the stranger", () => opensLinkForMoreCodes("bob", "the stranger's"), { session: false, status: 302, to: SIGN_IN }],
			["the stranger with it", () => asksForCode("alice", "the stranger's"), "TOO_MANY_CODES"],
			["where she signed in before", () => asks(9, "alice", "her laptop"), "accepted"],
			["also there no more than ten", () => asksForCode("alice"), "TOO_MANY_CODES"],
		]);
		yield* timePasses("1 hour");
		yield* outcomes([["an hour later", () => asksForCode("alice", "her train"), "accepted"]]);
	},
);

app.it(
	"one network asks 30 times and tries 100 times an hour, whosever address it is, and another network still gets in",
	[mailsCodes(), proxyNamesVisitors, passwordMember("alice")],
	function* ({ asksForCode, usesCode }) {
		function asks(from: number, to: number) {
			return Effect.map(
				Effect.forEach(
					Array.from({ length: to - from }, (_, index) => `guess${from + index}`),
					(name) => asksForCode(name, "the stranger's"),
				),
				(answers) => new Set(answers),
			);
		}
		function tries(times: number) {
			return Effect.map(Effect.replicateEffect(usesCode("alice", { from: "the stranger's" }), times), (answers) => new Set(answers));
		}
		yield* outcomes([
			["30 addresses", () => asks(0, 30), new Set(["accepted"])],
			["one more", () => asks(30, 31), new Set(["HTTP 429"])],
			["100 tries", () => tries(100), new Set([WRONG, OVER])],
			["one more try", () => tries(1), new Set(["HTTP 429"])],
			["alice asks", () => asksForCode("alice"), "accepted"],
			["alice", () => usesCode("alice"), "alice's account"],
		]);
	},
);

app.it(
	"while the mail is down alice hears it at once, and none of that counts against her ten codes",
	[mailsCodes(), passwordMember("alice")],
	function* ({ asksForCode, mailServiceIs, usesCode }) {
		function asks(times: number) {
			return Effect.map(Effect.replicateEffect(asksForCode("alice"), times), (answers) => new Set(answers));
		}
		mailServiceIs("down");
		yield* outcomes([["down", () => asks(10), new Set(["MAIL_UNAVAILABLE"])]]);
		mailServiceIs("up");
		yield* outcomes([
			["up again", () => asks(10), new Set(["accepted"])],
			["alice", () => usesCode("alice"), "alice's account"],
		]);
	},
);

app.it(
	"alice may take her last Google account away, because her address always lets her in",
	[googleAnswers, mailsCodes()],
	function* ({ googleSignIn, removesSignIn, returnsWithGoogle, asksForCode, usesCode, waysToSignIn }) {
		yield* asksForCode("alice");
		yield* usesCode("alice", { calls: "Alice" });
		yield* outcomes([["Google finds her", () => googleSignIn("alice"), "alice's account"]]);
		yield* returnsWithGoogle("alice");
		yield* outcomes([
			["removed", () => removesSignIn("alice", "Google"), "removed"],
			["left", () => waysToSignIn("alice"), []],
		]);
	},
);

guestApp.it(
	"a guest puts no address on the account that goes after a day, and gets one that stays with a code",
	[guestsMayTry, notesAndProjects, mailsCodes()],
	function* ({ asksForCode, changesEmail, triesTheApp, usesCode }) {
		yield* triesTheApp("robin");
		yield* outcomes([
			["an address for the guest", () => changesEmail({ cookie: "robin" }, undefined), "GUEST_HAS_NO_ADDRESS"],
			["a code", () => asksForCode("robin"), "accepted"],
			["an account", () => usesCode("robin", { calls: "Robin" }), "a new account for Robin"],
		]);
	},
);
