import { expect } from "vitest";
import { browserTraceLink } from "#modules/notes/test-support/browserTraceLink.ts";

browserTraceLink.it(
	"a browser span around alice's notes list is the root of the server's span for that request in the collector",
	[],
	function* ({ listNotes, serverChain }) {
		yield* listNotes();

		expect(yield* serverChain()).toStrictEqual(["unknown_service: notes.list", "notes-browser: notes.list", "notes-browser: browser lists notes"]);
	},
);
