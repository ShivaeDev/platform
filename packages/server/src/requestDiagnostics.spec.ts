import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesSite, signedIn, traced } from "#test/notes-app/traits.ts";

notesApp.it(
	"the app's spans are named by route and not by address, continue the trace of the caller, and leave out the check of secret fields",
	[servesSite, signedIn("alice"), traced()],
	function* ({ asksFor, reads, spans, stops }) {
		const caller = { parentSpanId: "0123456789abcdef", traceId: "0123456789abcdef0123456789abcdef" };

		yield* reads("alice", "theme", undefined, "post");
		yield* asksFor("/old-api?secret=value", { headers: { traceparent: `00-${caller.traceId}-${caller.parentSpanId}-01` }, method: "POST" });
		yield* asksFor("/unknown/42", { method: "POST" });
		yield* stops();

		yield* outcomes([
			["the call", () => spans("POST /rpc"), [{ kind: "server" }]],
			["the old API's", () => spans("POST /old-api"), [{ attributes: { "http.route": "/old-api" }, kind: "server", ...caller }]],
			[
				"one no route matches",
				() => spans("POST"),
				[{ attributes: expect.not.objectContaining({ "http.route": expect.anything() }), kind: "server" }],
			],
			[
				"the check of secret fields",
				() => Effect.map(spans(), (all) => all.map(({ name }) => name)),
				expect.not.arrayContaining([expect.stringMatching(/^Errors\./u)]),
			],
		]);
	},
);

notesApp.it("a refused call is logged once with its request, whether or not its contract asks for tracing itself", [], function* ({ logs, reads }) {
	const refused = {
		annotations: { requestId: expect.stringMatching(/^[a-f0-9]{32}$/u), "rpc.failure": "Unauthorized" },
		level: "Info" as const,
		message: "RPC failure",
	};

	yield* outcomes([
		["a theme, whose contract asks", () => reads("a visitor", "theme"), "failed with unauthorized"],
		["every note, whose contract does not", () => reads("a visitor", "every note", undefined, "post"), "failed with unauthorized"],
		["the theme's log", () => logs({ method: "theme.current" }), [refused]],
		["the notes' log", () => logs({ method: "notes.all" }), [refused]],
	]);
});
