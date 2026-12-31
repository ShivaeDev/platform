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
	[signedInAs({ alice: "member", bob: "guest" })],
	function* ({ gets, hears, shredded }) {
		yield* outcomes([
			[
				"behind a permission that only alice has",
				() => hears("POST", "/notes/shred"),
				{ "a stranger": unauthorized, alice: "shredded for alice", bob: forbidden },
			],
			["the notes were shredded for", () => shredded(), ["alice"]],
			["for whoever is signed in", () => hears("GET", "/notes.csv"), { "a stranger": unauthorized, alice: "alice", bob: "bob" }],
			["a body that is too large", () => hears("POST", "/upload", TOO_LARGE), { "a stranger": unauthorized, alice: tooLarge, bob: tooLarge }],
			["for anybody", () => hears("GET", "/logo"), { "a stranger": "logo", alice: "logo", bob: "logo" }],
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
			["an uploaded page", () => rulesOf({}, "/uploaded.html"), { cache: "private, no-store", content: "sandbox" }],
			["a page with a policy of its own", () => rulesOf({}, "/report.html"), { cache: "private, no-store", content: "default-src 'self'" }],
		]);
	},
);

app.it(
	"why a route failed stands in the log once, without the code from its link, and the visitor hears only that it did",
	[signedIn("alice")],
	function* ({ diagnosticMentions, downloads, gets, routeFailures }) {
		yield* outcomes([
			["a refusal says its reason", () => gets({}, "/missing"), { body: expect.stringContaining("No such note"), status: missing }],
			["a failure", () => gets({}, "/shared/secret-code"), { body: expect.not.stringContaining("disk 3"), status: failed }],
			["an outage", () => gets(alice, "/outage"), { body: expect.not.stringContaining("pool"), status: unavailable }],
			["a value that a stranger can send", () => gets({}, "/row"), { body: "", status: badRequest }],
			["the same for somebody who is signed in", () => gets(alice, "/own-row"), { body: "", status: badRequest }],
			["a download that breaks", () => downloads(alice, "/export.csv"), "broke off"],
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
					{ level: "Error", line: "Route defect", reason: expect.stringContaining("the ledger closed"), route: "/export.csv", user: "alice" },
				],
			],
			["the code", () => diagnosticMentions("secret-code"), []],
		]);
	},
);
