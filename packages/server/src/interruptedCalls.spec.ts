import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, traced, wrote } from "#test/notes-app/traits.ts";

notesApp.it(
	"a browser that gives up on a note while it is being saved stores nothing, and the log and the trace call the save interrupted, not failed",
	[signedIn("alice"), traced()],
	function* ({ givesUpWriting, leaks, logs, reads, spans, stops }) {
		yield* givesUpWriting("alice", "Buy milk");

		yield* outcomes([
			["her notes", () => reads("alice", "notes"), "nothing yet"],
			[
				"log",
				() => logs({ method: "notes.write" }),
				[{ level: "Debug", logSpans: { "rpc.duration": expect.any(Number) }, message: "RPC interrupted" }],
			],
			["the note in a log or a trace", () => leaks("Buy milk"), []],
		]);
		yield* stops();
		yield* outcomes([["trace", () => spans("notes.write"), [{ attributes: { "rpc.interrupted": true }, status: "unset" }]]]);
	},
);

notesApp.it(
	"once alice closes the page that shows her notes, a later note is no longer read for it",
	[signedIn("alice", "alice's tablet"), wrote("alice", "Buy milk")],
	function* ({ closes, countsFromNow, notesRead, shown, watches, writes }) {
		yield* watches("alice's tablet", "notes");
		yield* watches("alice", "notes");
		yield* countsFromNow();
		yield* closes("alice's tablet");

		yield* writes("alice", "Call mum");

		yield* outcomes([
			["her page", () => shown("alice", "notes"), ["Buy milk", "Buy milk, Call mum"]],
			["reads", () => notesRead(), ["alice's notes were read"]],
		]);
	},
);
