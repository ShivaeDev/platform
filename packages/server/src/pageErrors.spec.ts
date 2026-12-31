import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesSite, signedIn, traced, trustsProxy } from "#test/notes-app/traits.ts";

const ACCEPTED = { status: HttpStatus.fromLiteral("Accepted") };
const ERROR = "Browser error";
const NOBODY = expect.not.objectContaining({ "user.id": expect.anything() });
const NAMELESS = { attributes: NOBODY };
const PROBLEM = "application/problem+json";

notesApp.it(
	"an error on alice's page reaches the trace and the log without what she typed, the secrets in it, or her note's id",
	[signedIn("alice"), traced()],
	function* ({ leaks, logs, postsPageError, saidIn, spans, stops }) {
		const message = `Unexpected token '<redacted>', "<redacted>" is not valid JSON`;
		const stack = expect.stringContaining("pageFrame (https://www.notes.example/main.js?password=<redacted>");
		const secrets = ["yes, maybe later", "hidden-", "12345"];
		const address = "/notes/:id/edit?token=<redacted>";

		const answer = yield* postsPageError("alice", `Unexpected token 'y', "yes, maybe later" is not valid JSON`, {
			id: "0b8f6c1e-3d52-4a57-9c1f-6a2e8d4b7f10",
			kind: "unhandledrejection",
			stack: `SyntaxError: Unexpected token 'y', "yes, maybe later" is not valid JSON\n    at pageFrame (https://www.notes.example/main.js?password=hidden-stack-password:1:2)`,
		});
		yield* stops();

		yield* outcomes([
			["answer", answer, ACCEPTED],
			[
				"trace",
				() => spans("effect.error"),
				[{ attributes: { "error.severity": "Error" }, events: [{ attributes: { "exception.message": message, "exception.stacktrace": stack } }] }],
			],
			[
				"log",
				() => logs({ message: ERROR }),
				[
					{
						annotations: { "browser.kind": "unhandledrejection", requestId: "0b8f6c1e-3d52-4a57-9c1f-6a2e8d4b7f10" },
						level: "Error",
						reason: expect.stringContaining(message),
					},
				],
			],
			["the page's address", () => saidIn(address), ["log", "trace"]],
			["leaks", () => leaks(...secrets), []],
		]);
	},
);

notesApp.it(
	"an error in alice's page names the source file and line of the app's own script, and a script of an older release keeps its address",
	[signedIn("alice"), servesSite],
	function* ({ logs, postsPageError }) {
		const scripts = "https://www.notes.example/assets";
		const stack = `TypeError: Cannot open the note\n    at t (${scripts}/app-a1b2c3d4.js:1:9)\nopens@${scripts}/app-a1b2c3d4.js:1:9\n    at n (${scripts}/app-0ld5cr1pt.js:1:9)`;
		yield* postsPageError("alice", "Cannot open the note", { stack });

		yield* outcomes([
			[
				"log",
				() => logs({ message: ERROR }),
				[
					{
						reason: expect.stringMatching(
							/at t \(src\/client\/NoteCard\.tsx:3:5\)\n\s*opens@src\/client\/NoteCard\.tsx:3:5\n\s*at n \(https:\/\/www\.notes\.example\/assets\/app-0ld5cr1pt\.js:1:9\)/u,
						),
					},
				],
			],
		]);
	},
);

notesApp.it(
	"alice's error names her in the trace, the log and its request, and a visitor's names nobody",
	[signedIn("alice"), traced()],
	function* ({ logs, postsPageError, spans, stops }) {
		yield* outcomes([
			["alice's", () => postsPageError("alice", "Cannot open the note"), ACCEPTED],
			["a visitor's", () => postsPageError("a visitor", "Cannot sign in"), ACCEPTED],
		]);
		yield* stops();

		yield* outcomes([
			["errors", () => spans("effect.error"), [{ attributes: { "user.id": "alice" } }, NAMELESS]],
			["log", () => logs({ message: ERROR }), [{ annotations: { "user.id": "alice" } }, { annotations: NOBODY }]],
			["requests", () => spans("POST /_platform/errors"), [{ attributes: { "user.id": "alice" } }, NAMELESS]],
		]);
	},
);

notesApp.it(
	"a broken page may report twenty errors a minute whatever addresses it forges, and another visitor behind the same proxy still has twenty",
	[trustsProxy("127.0.0.1")],
	function* ({ postsPageErrors }) {
		yield* outcomes([
			["twenty reports", () => postsPageErrors(20, "203.0.113.1"), [ACCEPTED.status]],
			["one more", () => postsPageErrors(1, "203.0.113.1"), [HttpStatus.fromLiteral("TooManyRequests")]],
			["another visitor", () => postsPageErrors(1, "203.0.113.2"), [ACCEPTED.status]],
		]);
	},
);

notesApp.it(
	"a report from another site, of a kind the app does not know or too long to be an error is refused and recorded nowhere",
	[traced(), trustsProxy("127.0.0.1")],
	function* ({ logs, pagePosts, postsPageError, saidIn, spans, stops }) {
		const foreign = { allowedOrigin: undefined, status: HttpStatus.fromLiteral("Forbidden") };
		const malformed = {
			body: expect.stringContaining("The body is not a browser error report"),
			contentType: PROBLEM,
			status: HttpStatus.fromLiteral("BadRequest"),
		};

		yield* outcomes([
			["another site's error", () => pagePosts("error", "https://reader.example"), foreign],
			["another site's trace", () => pagePosts("trace", "https://reader.example"), foreign],
			["an unknown kind", () => postsPageError("a visitor", "Cannot open the note", { kind: "unknown" }), malformed],
			["over 16 KiB", () => postsPageError("a visitor", "x".repeat(17_000)), malformed],
		]);
		yield* stops();

		yield* outcomes([
			["errors in the trace", () => spans("effect.error"), []],
			["errors in the log", () => logs({ message: ERROR }), []],
			["collected page traces", () => saidIn("nested render"), []],
		]);
	},
);

notesApp.it(
	"the pages inside the iPhone and the Android app may post their errors and traces through the proxy, and both are recorded",
	[traced(), trustsProxy("127.0.0.1")],
	function* ({ logs, pageAsksToPost, pagePosts, saidIn }) {
		const [iPhone, android] = ["capacitor://localhost", "https://localhost"];
		const shared = { allowedHeaders: "content-type", credentials: undefined, status: HttpStatus.fromLiteral("NoContent") };

		yield* outcomes([
			["the iPhone asks to post its error", () => pageAsksToPost("error", iPhone), { ...shared, allowedOrigin: iPhone }],
			["the iPhone asks to post its trace", () => pageAsksToPost("trace", iPhone), { ...shared, allowedOrigin: iPhone }],
			["the iPhone's error", () => pagePosts("error", iPhone), { ...ACCEPTED, allowedOrigin: iPhone, credentials: undefined }],
			["the iPhone's trace", () => pagePosts("trace", iPhone), { allowedOrigin: iPhone, status: HttpStatus.fromLiteral("OK") }],
			["the Android phone asks to post its error", () => pageAsksToPost("error", android), { ...shared, allowedOrigin: android }],
			["the Android phone's error", () => pagePosts("error", android), { ...ACCEPTED, allowedOrigin: android }],
			["the Android phone's trace", () => pagePosts("trace", android), { allowedOrigin: android, status: HttpStatus.fromLiteral("OK") }],
			["log", () => logs({ message: ERROR }), Array.from({ length: 2 }, () => ({ reason: expect.stringContaining("Cannot open the note") }))],
			["collected traces", () => saidIn("nested render"), ["trace"]],
		]);
	},
);
