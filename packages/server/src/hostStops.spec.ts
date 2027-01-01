import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { host } from "#test/app-host/story.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, traced } from "#test/notes-app/traits.ts";

host.it(
	"a host that stops during a download finishes it and is gone at once, though the visitor keeps the connection open",
	[],
	function* ({ stopsDuringDownload }) {
		expect(yield* stopsDuringDownload()).toStrictEqual({ download: "first half, second half", host: "stopped" });
	},
);

notesApp.it(
	"a note that alice is saving when the host is told to stop is saved once, and she hears that it was",
	[signedIn("alice", "alice's tablet")],
	function* ({ hostStopsWhileWriting, reads, restarts }) {
		const answer = yield* hostStopsWhileWriting("alice", "Buy milk");
		yield* restarts();

		yield* outcomes([
			["alice's answer", answer, "written"],
			["her notes", () => reads("alice's tablet", "notes"), "Buy milk"],
		]);
	},
);

notesApp.it(
	"a host that stops closes its open pages before its database and its trace export, so the last thing a page asks still succeeds and is traced",
	[signedIn("alice"), traced()],
	function* ({ follows, noticed, spans, stops }) {
		yield* follows("alice");

		yield* stops();

		yield* outcomes([
			["the page's last query", () => noticed(), ["the page was told goodbye"]],
			["its trace", () => spans("goodbye"), [{ status: "unset" }]],
		]);
	},
);
