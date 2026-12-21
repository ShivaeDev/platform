import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { browserErrors } from "#test/app-host/diagnostics.ts";
import { assets } from "#test/app-host/options.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"a page, and a request no route matches, are traced by their path with each id masked, so the spans still say what was asked for",
	[collector(), assets],
	function* ({ close, exportMentions, request }) {
		yield* request("/customers/12345/notes", { headers: { accept: "text/html" } });
		yield* request("/people/alice@example.com/visits", { method: "POST" });

		yield* close();

		yield* outcomes([
			["masked addresses", () => exportMentions("/customers/:id/notes", "/people/:id/visits"), ["/customers/:id/notes", "/people/:id/visits"]],
			["leaked ids", () => exportMentions("12345", "alice@example.com"), []],
		]);
	},
);

host.it(
	"a browser error report names the page it happened on with each id masked, in its exported report and its log",
	[collector(), browserErrors({ log: true })],
	function* ({ close, exportMentions, logMentions, reportBrowserError }) {
		yield* reportBrowserError("Cannot open the note");

		yield* close();

		yield* outcomes([
			["exported page", () => exportMentions("/customers/:id/notes"), ["/customers/:id/notes"]],
			["logged page", () => logMentions("/customers/:id/notes"), ["/customers/:id/notes"]],
			["leaked ids", () => exportMentions("12345"), []],
			["logged ids", () => logMentions("12345"), []],
		]);
	},
);
