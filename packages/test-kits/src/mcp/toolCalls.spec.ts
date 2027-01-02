import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesTools } from "#test/notesTools.ts";

notesTools.it(
	"each person's AI client gets that person's answers and tools, and the story reads the cause that a client is never told",
	[],
	function* ({ calls, tools }) {
		yield* outcomes([
			["Ada's tools", () => tools("Ada"), ["read_note", "whose_github", "sign_note", "export_notes", "search_archive", "count_notes"]],
			["Bob's tools", () => tools("Bob"), ["read_note", "whose_github", "sign_note", "export_notes", "search_archive"]],
			["Ada's note", () => calls("Ada", "read_note", { id: 0 }), { answer: { title: "Milk" } }],
			["Bob's note", () => calls("Bob", "read_note", { id: 0 }), { answer: { title: "Keys" } }],
			["Ada's GitHub account", () => calls("Ada", "whose_github"), { answer: { accountIds: ["1001"] } }],
			["Bob's, who has none", () => calls("Bob", "whose_github"), { answer: { accountIds: [] } }],
			["the program that Ada uses", () => calls("Ada", "sign_note"), { answer: { signedBy: "Claude" } }],
			["the one that Bob uses", () => calls("Bob", "sign_note"), { answer: { signedBy: "Evening" } }],
			["a note that Ada does not have", () => calls("Ada", "read_note", { id: 8 }), { refused: "Note not found" }],
			["a note without its id", () => calls("Ada", "read_note"), { refused: expect.stringContaining("id") }],
			["the statistics for Ada", () => calls("Ada", "count_notes"), { answer: { notes: 2 } }],
			["the statistics for Bob", () => calls("Bob", "count_notes"), { refused: "Tool 'count_notes' not found" }],
			[
				"a tool that crashes",
				() => calls("Ada", "export_notes"),
				{ cause: expect.stringContaining("the export folder is gone"), refused: "Something went wrong. Try again." },
			],
			[
				"a tool whose archive is down",
				() => calls("Ada", "search_archive"),
				{ cause: expect.stringContaining("the archive refused the connection"), refused: "The service is unavailable. Try again later." },
			],
			["a local program, where nobody signs in", () => calls("nobody", "get_weather"), { answer: { sky: "clear" } }],
		]);
	},
);
