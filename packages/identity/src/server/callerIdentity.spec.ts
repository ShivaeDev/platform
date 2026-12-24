import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { OUTAGE_WORDS } from "#test/app/host.ts";
import { signedInAs } from "#test/app/memberTraits.ts";
import { app, signedIn, userWithoutAccounts, userWithoutEmailVerified } from "#test/app/story.ts";
import { everyStream } from "#test/app/streamVerbs.ts";

const ALICE_GITHUB = [{ accountId: "1001", providerId: "github" }];
const AUTH_UNAVAILABLE = "failed with auth unavailable";
const UNAUTHORIZED = "failed with unauthorized";

app.it(
	"when alice and bob call at the same time, each answer, log and span names its own caller",
	[signedIn("alice", "bob")],
	function* ({ callsAtOnce, handled, hostStops, tracedCallers }) {
		const answers = yield* callsAtOnce(["alice", "bob", "alice", "bob"]);
		yield* hostStops();

		yield* outcomes([
			["answers", answers, ["request-1: alice", "request-2: bob", "request-3: alice", "request-4: bob"]],
			["logs", () => handled(), ["request-1: alice", "request-2: bob", "request-3: alice", "request-4: bob"]],
			["spans", () => tracedCallers(), ["request-1: alice", "request-2: bob", "request-3: alice", "request-4: bob"]],
		]);
	},
);

app.it(
	"a handler sees alice's identity as her id alone, and her email, name and role only through her session user",
	[signedIn("alice")],
	function* ({ sees, userId }) {
		const id = yield* userId("alice");

		expect(yield* sees({ bearer: "alice" })).toStrictEqual({
			identity: { id },
			user: {
				email: "alice@example.test",
				emailVerified: true,
				id,
				name: "alice",
				permissions: [expect.anything()],
				recentSignIn: true,
				role: "member",
			},
		});
	},
);

app.it(
	"a public greeting names bob when he is signed in and greets anyone else, who may not ask who they are",
	[signedIn("bob")],
	function* ({ greeting, identity }) {
		yield* outcomes([
			["bob's greeting", () => greeting({ cookie: "bob" }), "hello bob"],
			["a stranger's greeting", () => greeting({}), "hello anonymous"],
			["a stranger's identity", () => identity({}), UNAUTHORIZED],
		]);
	},
);

app.it(
	"while the session storage is down nobody is taken for signed out: alice hears that auth is unavailable even on a public page, what she left open ends the same way, no door opens, and the log redacts her cookie",
	[signedInAs({ alice: "owner" })],
	function* ({
		announceChange,
		followsEverything,
		greeting,
		identity,
		messageShown,
		openedDoors,
		opensEveryDoor,
		providerFailures,
		sessionStorageFails,
		streamEndings,
	}) {
		const failure = { cookie: "<redacted>", logged: "Authentication provider failed", message: "database closed" };
		const page = { cookie: "alice", from: "the app" };
		yield* followsEverything(page);

		yield* sessionStorageFails();

		yield* outcomes([
			["identity", () => identity({ cookie: "alice" }), AUTH_UNAVAILABLE],
			["greeting", () => greeting({ cookie: "alice" }), AUTH_UNAVAILABLE],
			[
				"provider failures",
				() => providerFailures(),
				[
					{ ...failure, method: "ids.whoami" },
					{ ...failure, method: "public.greeting" },
				],
			],
			[
				"the doors",
				() => opensEveryDoor({ cookie: "alice" }),
				{ books: AUTH_UNAVAILABLE, notes: AUTH_UNAVAILABLE, sessions: AUTH_UNAVAILABLE, shredder: AUTH_UNAVAILABLE },
			],
			["what she reads", () => messageShown({ cookie: "alice" }), OUTAGE_WORDS],
			["the handlers that ran, all while she opened her page", () => openedDoors(), ["the notes: alice"]],
		]);
		yield* announceChange();
		expect(yield* streamEndings()).toStrictEqual(everyStream(AUTH_UNAVAILABLE));
	},
);

app.it(
	"a provider's user without emailVerified fails the operations that read the user, before any account lookup, and a log names the field without values",
	[userWithoutEmailVerified, signedIn("alice")],
	function* ({ accountLookups, accountReads, errors, identity, sees, userId }) {
		const caller = { bearer: "alice" };
		yield* outcomes([
			["the session user", () => sees(caller), AUTH_UNAVAILABLE],
			[
				"errors",
				() => errors(),
				[
					"The session provider returned a user without a valid emailVerified, so the request fails with AuthUnavailable. A provider that serves SessionUser returns id, name, email and emailVerified on its user.",
				],
			],
			["the linked accounts", () => accountReads(caller), AUTH_UNAVAILABLE],
			["account lookups", () => accountLookups(), 0],
		]);
		expect(yield* identity(caller)).toStrictEqual({ id: yield* userId("alice") });
	},
);

app.it(
	"a handler reads alice's linked accounts without a token or row id, and asks for them once per call however often it reads",
	[signedIn("alice")],
	function* ({ accountLookups, accountReads }) {
		yield* outcomes([
			["reads", () => accountReads({ bearer: "alice" }), [ALICE_GITHUB, ALICE_GITHUB, ALICE_GITHUB]],
			["lookups", () => accountLookups(), 1],
		]);
	},
);

app.it(
	"only the request itself says who calls and from where: an RPC message that carries alice's cookie or bearer signs nobody in",
	[signedIn("alice")],
	function* ({ profile, smuggled }) {
		const message = yield* smuggled("alice");
		yield* outcomes([
			["over HTTP", () => profile({ message }), UNAUTHORIZED],
			["over the socket", () => profile({ message }, "socket"), UNAUTHORIZED],
			["the same headers on the request", () => profile({ bearer: "alice", cookie: "alice" }), "alice's profile"],
		]);
	},
);

app.it(
	"a provider's user without providerAccounts reaches the handler, only its reads of the accounts fail, and a log names what is missing",
	[userWithoutAccounts, signedIn("alice")],
	function* ({ accountReads, errors }) {
		yield* outcomes([
			["reads", () => accountReads({ bearer: "alice" }), ["AuthUnavailable", "AuthUnavailable", "AuthUnavailable"]],
			[
				"errors",
				() => errors(),
				[
					"The session provider returned a user without providerAccounts, so what asks for them fails with AuthUnavailable. A provider that serves SessionUserWithProviderAccounts returns providerAccounts on its user, an Effect of a list of accountId and providerId.",
				],
			],
		]);
	},
);
