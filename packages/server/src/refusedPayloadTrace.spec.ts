import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { refusesNotes } from "#test/app-host/refusesNotes.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"a refused RPC's payload is masked whole on every exported span, while its failure log still names the method",
	[collector(), refusesNotes],
	function* ({ callRpc, close, exportMentions }) {
		yield* callRpc("saveNote", { note: "a private note about alice" });

		yield* close();

		yield* outcomes([
			["failure exported", () => exportMentions("RPC failure", "saveNote"), ["RPC failure", "saveNote"]],
			["leaked payload", () => exportMentions("a private note about alice"), []],
		]);
	},
);
