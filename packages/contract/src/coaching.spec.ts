import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";

notesApp.it(
	"olivia coaches alice: over one connection she writes in alice's journal and in her own, a call that names erin goes to erin, and each open journal stays whose it is",
	[],
	function* ({ alice, erin, olivia }) {
		yield* olivia.opens("my journal", "alice's journal", "alice's journal, through her binding", "erin's journal, through alice's binding");

		yield* outcomes([
			["olivia writes for alice", () => olivia.writesInJournal("Ran 5k", { for: "alice" }), "done"],
			["olivia writes her own", () => olivia.writesInJournal("Swam 1k"), "done"],
			["olivia writes for alice in a call that names erin", () => olivia.writesInJournal("Lifted", { for: "alice", naming: "erin" }), "done"],
			["alice writes in her own browser", () => alice.writesInJournal("Slept 8h"), "done"],
			["olivia's journal", () => olivia.shown("my journal"), ["olivia: ", "olivia: Swam 1k"]],
			["alice's journal", () => olivia.shown("alice's journal"), ["alice: ", "alice: Ran 5k", "alice: Ran 5k, Slept 8h"]],
			[
				"alice's journal through her binding",
				() => olivia.shown("alice's journal, through her binding"),
				["alice: ", "alice: Ran 5k", "alice: Ran 5k, Slept 8h"],
			],
			["erin's journal through alice's binding", () => olivia.shown("erin's journal, through alice's binding"), ["erin: ", "erin: Lifted"]],
			["erin's journal", () => Effect.andThen(erin.opens("my journal"), erin.shown("my journal")), ["erin: Lifted"]],
			["whose stream olivia follows through alice's binding", () => olivia.journalOwner("alice"), "alice"],
			["olivia's connections", () => Effect.map(olivia.connections(), ({ open, opened }) => ({ open, opened })), { open: 1, opened: 1 }],
		]);
	},
);

notesApp.it(
	"a page stored for olivia never hands alice's journal to olivia's own, and binding alice twice gives React one action",
	[],
	function* ({ olivia }) {
		expect(yield* olivia.journalKeys()).toStrictEqual({
			"alice's journal named in the call": "AtomRpc:journal.entries:journal:subject:alice",
			"alice's journal through her binding": "AtomRpc:journal.entries:journal:subject:alice",
			"her own journal": "AtomRpc:journal.entries:journal",
			"the write of a second binding": "the same",
		});
	},
);
