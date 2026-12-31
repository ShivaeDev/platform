import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { bodyLimit, servesOldApiOnly, servesSite, signedIn, wrote } from "#test/notes-app/traits.ts";

const NDJSON = { "content-type": "application/ndjson" };
const PRIVATE = "private, no-store";

notesApp.it(
	"no answer to a call is ever kept by a browser or a proxy: not a note, a stream, a refusal beside an answer, a broken post, a wrong one or one that is too large",
	[servesSite, bodyLimit(512), signedIn("alice"), wrote("alice", "Buy milk")],
	function* ({ asksFor, callsTogether }) {
		const own = { payload: { owner: "alice" }, tag: "notes.own" };
		yield* outcomes([
			["her notes", () => callsTogether([own], "alice"), { body: expect.stringContaining("Buy milk"), cached: PRIVATE, status: 200 }],
			[
				"her download",
				() => callsTogether([{ tag: "notes.download" }], "alice"),
				{ body: expect.stringContaining("Buy milk"), cached: PRIVATE, status: 200 },
			],
			[
				"a note she may not read beside her theme",
				() =>
					callsTogether(
						[
							{ payload: { owner: "bob" }, tag: "notes.own" },
							{ payload: {}, tag: "theme.current" },
						],
						"alice",
					),
				{
					body: expect.stringMatching(/ReadDenied[\s\S]*alice's theme is not chosen|alice's theme is not chosen[\s\S]*ReadDenied/u),
					cached: PRIVATE,
				},
			],
			["a broken post", () => asksFor("/rpc", { body: "{nothing}\n", headers: NDJSON, method: "POST" }), { cached: PRIVATE, status: 200 }],
			[
				"a form's JSON",
				() => asksFor("/rpc", { body: "{}\n", headers: { "content-type": "application/json" }, method: "POST" }),
				{ cached: PRIVATE, status: 403 },
			],
			["a post over the limit", () => asksFor("/rpc", { body: "x".repeat(513), headers: NDJSON, method: "POST" }), { cached: PRIVATE, status: 413 }],
			[
				"one in chunks",
				() => asksFor("/rpc", { body: "x".repeat(513), chunked: true, headers: NDJSON, method: "POST" }),
				{ cached: PRIVATE, status: 413 },
			],
		]);
	},
);

notesApp.it(
	"a post that lost its last newline gets the answers it would have got with it, whole or in chunks",
	[signedIn("alice")],
	function* ({ asksFor, callsTogether, themeSaves }) {
		const calls = [
			{ payload: { theme: "Café" }, tag: "theme.save" },
			{ payload: { together: false }, tag: "visits.read" },
		];

		const whole = yield* callsTogether(calls, "alice");

		expect(whole.body).toContain("alice visits alice as alice");
		const same = { body: whole.body, status: 200 };
		yield* outcomes([
			["without it", () => callsTogether(calls, "alice", { unfinished: true }), same],
			["in chunks", () => callsTogether(calls, "alice", { chunked: true }), same],
			["in chunks without it", () => callsTogether(calls, "alice", { chunked: true, unfinished: true }), same],
			["themes saved", () => themeSaves(), Array.from({ length: 4 }, () => "alice saved a theme")],
			[
				"a broken post without it",
				() => asksFor("/rpc", { body: "{nothing}", headers: NDJSON, method: "POST" }),
				{ body: expect.stringContaining("NdjsonDecodeError"), status: 200 },
			],
		]);
	},
);

notesApp.it("an app that has moved no call yet keeps its old API at /rpc and is healthy", [servesOldApiOnly], function* ({ asksFor }) {
	yield* outcomes([
		["the old API", () => asksFor("/rpc", { body: "hello", method: "POST" }), { body: "hello from 127.0.0.1, forwarded by nobody", status: 200 }],
		["the health", () => asksFor("/health"), { cached: "no-store", status: 200 }],
	]);
});
