import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accountLookupFails, app, signedIn, userWithoutEmailVerified } from "#test/app/story.ts";

const ALICE_GITHUB = [{ accountId: "alice-github", providerId: "github" }];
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
			user: { email: "alice@example.test", emailVerified: true, id, name: "alice", permissions: [expect.anything()], role: "member" },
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
	"while the session storage is down alice is told auth is unavailable even on a public call, and the log names each method and redacts her cookie",
	[signedIn("alice")],
	function* ({ greeting, identity, providerFailures, sessionStorageFails }) {
		const failure = { cookie: "<redacted>", logged: "Authentication provider failed", message: "database closed" };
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
		]);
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
	"a failed account lookup is not remembered, so the next read in the same call asks again and gets alice's accounts",
	[signedIn("alice"), accountLookupFails(1)],
	function* ({ accountReads }) {
		expect(yield* accountReads({ bearer: "alice" })).toStrictEqual(["AuthUnavailable", ALICE_GITHUB, ALICE_GITHUB]);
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
