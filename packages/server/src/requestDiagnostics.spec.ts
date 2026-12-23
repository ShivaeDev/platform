import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { traced } from "#test/notes-app/traced.ts";
import { servesSite, signedIn } from "#test/notes-app/traits.ts";

notesApp.it(
	"the app's spans are named by route and not by address, continue the trace of the caller, and share one prefix per package",
	[servesSite, signedIn("alice"), traced()],
	function* ({ asksFor, exportedSpanNamesWithPrefixes, reads, serverSpan, serverSpanNames, stops }) {
		const caller = { parentSpanId: "0123456789abcdef", traceId: "0123456789abcdef0123456789abcdef" };

		yield* reads("alice", "theme", undefined, "post");
		yield* asksFor("/old-api?secret=value", { headers: { traceparent: `00-${caller.traceId}-${caller.parentSpanId}-01` }, method: "POST" });
		yield* asksFor("/unknown/42", { method: "POST" });
		yield* stops();

		yield* outcomes([
			["requests", () => serverSpanNames(), ["POST", "POST /old-api", "POST /rpc"]],
			["the old API's", () => serverSpan("POST /old-api"), { attributes: { "http.route": "/old-api" }, ...caller }],
			["one no route matches", () => serverSpan("POST"), { attributes: expect.not.objectContaining({ "http.route": expect.anything() }) }],
			[
				"the host's and the database's, and none of the check of secret fields",
				() => exportedSpanNamesWithPrefixes("Errors.", "Server.", "Sql."),
				[
					"Server.hostTransport",
					"Server.pageScript",
					"Server.prerenderedPages",
					"Sql.applyPostgresSettings",
					"Sql.assertPostgresMigrations",
					"Sql.listenForChanges",
					"Sql.makePostgresClient",
					"Sql.pendingPostgresMigrations",
					"Sql.postgresStream",
				],
			],
		]);
	},
);

notesApp.it(
	"a refused call is logged once with its request, whether or not its contract asks for tracing itself",
	[],
	function* ({ reads, rpcLogs }) {
		const refused = {
			annotations: { requestId: expect.stringMatching(/^[a-f0-9]{32}$/u), "rpc.failure": "Unauthorized" },
			level: "Info" as const,
			message: "RPC failure",
		};

		yield* outcomes([
			["a theme, whose contract asks", () => reads("a visitor", "theme"), "failed with unauthorized"],
			["every note, whose contract does not", () => reads("a visitor", "every note", undefined, "post"), "failed with unauthorized"],
			["the theme's log", () => rpcLogs("theme.current"), [refused]],
			["the notes' log", () => rpcLogs("notes.all"), [refused]],
		]);
	},
);
