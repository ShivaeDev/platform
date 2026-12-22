import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { takesPageErrors, takesPageTraces, traced } from "#test/notes-app/reporting.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, trustsProxy } from "#test/notes-app/traits.ts";

const ACCEPTED = { status: HttpStatus.fromLiteral("Accepted") };
const NAMELESS = { attributes: expect.not.objectContaining({ "user.id": expect.anything() }) };
const PROBLEM = "application/problem+json";

notesApp.it(
	"an error on alice's page reaches the trace and the log without what she typed, the secrets in it, her note's id or her name, and nobody looks her up",
	[signedIn("alice"), traced(), takesPageErrors({ log: true })],
	function* ({ exportMentions, logMentions, pageErrorLogs, pageErrorSpans, postsPageError, sessionLookups, stops }) {
		const message = `Unexpected token '<redacted>', "<redacted>" is not valid JSON`;
		const stack = expect.stringContaining("pageFrame (https://www.notes.example/main.js?password=<redacted>");
		const secrets = ["yes, maybe later", "hidden-", "12345"];
		const address = "/notes/:id/edit?token=<redacted>";

		const answer = yield* postsPageError("alice", `Unexpected token 'y', "yes, maybe later" is not valid JSON`, {
			stack: `SyntaxError: Unexpected token 'y', "yes, maybe later" is not valid JSON\n    at pageFrame (https://www.notes.example/main.js?password=hidden-stack-password:1:2)`,
		});
		yield* stops();

		yield* outcomes([
			["answer", () => Effect.succeed(answer), ACCEPTED],
			[
				"trace",
				() => pageErrorSpans(),
				[{ attributes: { "error.severity": "Error" }, exceptions: [{ "exception.message": message, "exception.stacktrace": stack }] }],
			],
			["name in the trace", () => pageErrorSpans(), [NAMELESS]],
			["log", () => pageErrorLogs(), [{ level: "Error", text: expect.stringContaining(message) }]],
			["page address in the trace", () => exportMentions(address), [address]],
			["page address in the log", () => logMentions(address), [address]],
			["leaked into the trace", () => exportMentions(...secrets), []],
			["leaked into the log", () => logMentions(...secrets), []],
			["session lookups", () => sessionLookups(), []],
		]);
	},
);

notesApp.it(
	"an app that takes errors from signed-in pages only refuses a visitor's, takes alice's without naming her, and refuses hers too in an outage, without saying why",
	[signedIn("alice"), traced(), takesPageErrors({ requireSession: true })],
	function* ({ pageErrorLogs, pageErrorSpans, postsPageError, stops, storeGoesDown }) {
		yield* outcomes([
			[
				"a visitor's",
				() => postsPageError("a visitor", "Cannot open the note"),
				{
					body: expect.stringContaining("Sign in to report browser errors"),
					contentType: PROBLEM,
					status: HttpStatus.fromLiteral("Unauthorized"),
				},
			],
			["alice's", () => postsPageError("alice", "Cannot open the note"), ACCEPTED],
		]);

		yield* storeGoesDown();

		yield* outcomes([
			[
				"alice's in the outage",
				() => postsPageError("alice", "Cannot open the note"),
				{
					body: expect.not.stringContaining("The session store is down"),
					contentType: PROBLEM,
					status: HttpStatus.fromLiteral("ServiceUnavailable"),
				},
			],
		]);
		yield* stops();
		yield* outcomes([
			["trace", () => pageErrorSpans(), [NAMELESS]],
			["log", () => pageErrorLogs(), []],
		]);
	},
);

notesApp.it(
	"an app that asks whose page failed gets alice's id on her error and its request, and takes a visitor's error without one",
	[signedIn("alice"), traced(), takesPageErrors({ includeUserId: true })],
	function* ({ pageErrorSpans, postsPageError, serverSpan, stops }) {
		yield* postsPageError("alice", "Cannot open the note");
		const answer = yield* postsPageError("a visitor", "Cannot sign in");
		yield* stops();

		yield* outcomes([
			["the visitor's answer", () => Effect.succeed(answer), ACCEPTED],
			["errors", () => pageErrorSpans(), [{ attributes: { "user.id": "alice" } }, NAMELESS]],
			["alice's request", () => serverSpan("POST /_platform/errors"), { attributes: { "user.id": "alice" } }],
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
	[traced(), takesPageErrors({ log: true }), takesPageTraces, trustsProxy("127.0.0.1")],
	function* ({ exportMentions, pageErrorLogs, pageErrorSpans, pagePosts, postsPageError, stops }) {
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
			["errors in the trace", () => pageErrorSpans(), []],
			["errors in the log", () => pageErrorLogs(), []],
			["collected page traces", () => exportMentions("nested render"), []],
		]);
	},
);

notesApp.it(
	"the pages inside the iPhone and the Android app may post their errors and traces through the proxy, and both are recorded",
	[traced(), takesPageErrors({ log: true }), takesPageTraces, trustsProxy("127.0.0.1")],
	function* ({ exportMentions, pageAsksToPost, pageErrorLogs, pagePosts }) {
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
			["log", () => pageErrorLogs(), Array.from({ length: 2 }, () => ({ text: expect.stringContaining("Cannot open the note") }))],
			["collected traces", () => exportMentions("nested render"), ["nested render"]],
		]);
	},
);
