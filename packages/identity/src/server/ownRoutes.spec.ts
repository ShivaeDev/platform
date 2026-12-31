import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn, signedInAs } from "#test/app/story.ts";

const [badRequest, failed, forbidden, missing, tooLarge, unauthorized, unavailable] = [
	HttpStatus.fromLiteral("BadRequest"),
	HttpStatus.fromLiteral("InternalServerError"),
	HttpStatus.fromLiteral("Forbidden"),
	HttpStatus.fromLiteral("NotFound"),
	HttpStatus.fromLiteral("PayloadTooLarge"),
	HttpStatus.fromLiteral("Unauthorized"),
	HttpStatus.fromLiteral("ServiceUnavailable"),
];
const alice = { cookie: "alice" };
const TOO_LARGE = "x".repeat(1024 * 1024 + 1);

app.it(
	"a route of the app serves whom it names, as themselves, and refuses the others before it reads what they send or does what they ask",
	[signedInAs({ alice: "member", bob: "guest", erin: "editor" })],
	function* ({ gets, hears, shredded }) {
		yield* outcomes([
			[
				"behind a permission that bob lacks",
				() => hears("POST", "/notes/shred"),
				{ "a stranger": unauthorized, alice: "shredded for alice", bob: forbidden, erin: "shredded for erin" },
			],
			["the notes were shredded for", () => shredded(), ["alice", "erin"]],
			[
				"for whoever may read everybody's notes",
				() => hears("GET", "/everybody.csv"),
				{ "a stranger": unauthorized, alice: forbidden, bob: forbidden, erin: "erin" },
			],
			["for whoever is signed in", () => hears("GET", "/notes.csv"), { "a stranger": unauthorized, alice: "alice", bob: "bob", erin: "erin" }],
			[
				"a body that is too large",
				() => hears("POST", "/upload", TOO_LARGE),
				{ "a stranger": unauthorized, alice: tooLarge, bob: tooLarge, erin: tooLarge },
			],
			["for anybody", () => hears("GET", "/logo"), { "a stranger": "logo", alice: "logo", bob: "logo", erin: "logo" }],
			[
				"a page of another site",
				() => gets({ ...alice, from: "https://attacker.example" }, "/notes.csv"),
				{ body: expect.anything(), status: forbidden },
			],
		]);
	},
);

app.it(
	"no cache keeps what alice downloads and no page that somebody uploaded runs as the app, unless the route says so itself",
	[signedIn("alice")],
	function* ({ rulesOf }) {
		yield* outcomes([
			["her notes", () => rulesOf(alice, "/notes.csv"), { cache: "private, no-store", content: null }],
			["a logo with a rule of its own", () => rulesOf({}, "/logo"), { cache: "public, max-age=60", content: null }],
			["an uploaded drawing", () => rulesOf({}, "/uploaded.svg"), { cache: "private, no-store", content: "sandbox" }],
			["a refusal", () => rulesOf({}, "/notes.csv"), { cache: "private, no-store", content: null }],
			["an uploaded page", () => rulesOf({}, "/uploaded.html"), { cache: "private, no-store", content: "sandbox" }],
			["a page with a policy of its own", () => rulesOf({}, "/report.html"), { cache: "private, no-store", content: "default-src 'self'" }],
		]);
	},
);

app.it(
	"why a route failed stands in the log once, without the code from its link, and the visitor hears only that it did",
	[signedIn("alice")],
	function* ({ diagnosticMentions, downloads, gets, hostStops, linesOf, routeFailures }) {
		yield* outcomes([
			["a refusal says its reason", () => gets({}, "/missing"), { body: expect.stringContaining("No such note"), status: missing }],
			["a failure", () => gets({}, "/shared/secret-code"), { body: expect.not.stringContaining("disk 3"), status: failed }],
			["an outage", () => gets(alice, "/outage"), { body: expect.not.stringContaining("pool"), status: unavailable }],
			["a value that a stranger can send", () => gets({}, "/row"), { body: "", status: badRequest }],
			["the same for somebody who is signed in", () => gets(alice, "/own-row"), { body: "", status: badRequest }],
			["a download that breaks on a row that is gone", () => downloads(alice, "/export.csv"), "broke off"],
			["a download during an outage", () => downloads(alice, "/large.csv"), "broke off"],
			[
				"the log",
				() => routeFailures(),
				[
					{ level: "Error", line: "Route defect", reason: expect.stringContaining("disk 3 is full"), route: "/shared/:token" },
					{
						level: "Warn",
						line: "Route infrastructure failure",
						reason: expect.stringContaining("the pool is empty"),
						route: "/outage",
						user: "alice",
					},
					{ level: "Warn", line: "Route could not read a value", reason: expect.stringContaining("Expected number"), route: "/row" },
					{
						level: "Error",
						line: "Route could not read a value",
						reason: expect.stringContaining("Expected number"),
						route: "/own-row",
						user: "alice",
					},
					{ level: "Error", line: "Route defect", reason: expect.stringContaining("NoSuchElement"), route: "/export.csv", user: "alice" },
					{
						level: "Warn",
						line: "Route infrastructure failure",
						reason: expect.stringContaining("the pool is empty"),
						route: "/large.csv",
						user: "alice",
					},
				],
			],
			["lines from inside a download", () => linesOf("Reading row 2"), ["/export.csv for alice", "/large.csv for alice"]],
			["finished downloads", () => linesOf("HTTP request").slice(-2), ["/export.csv for alice", "/large.csv for alice"]],
			[
				"the code, also in the traces that the host sends when it stops",
				() =>
					Effect.andThen(
						hostStops(),
						Effect.sync(() => diagnosticMentions("secret-code")),
					),
				[],
			],
		]);
	},
);

app.it(
	"a tool of an agent behind a route finds the person of the session, whoever the page says it is",
	[signedInAs({ alice: "member", bob: "guest" })],
	function* ({ helperKnows }) {
		yield* outcomes([
			["alice", () => helperKnows(alice), "alice"],
			["bob", () => helperKnows({ cookie: "bob" }), "bob"],
			["a stranger", () => helperKnows({}), unauthorized],
			["a page of another site", () => helperKnows({ ...alice, from: "https://attacker.example" }), forbidden],
		]);
	},
);
