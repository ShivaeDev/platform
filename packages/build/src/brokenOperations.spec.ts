import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApplication, project } from "#test/project.ts";

project.it(
	"generate shows the compile errors behind an operation it cannot read first, and how to write one whose run is an arrow",
	[notesApplication],
	function* ({ generates, writes }) {
		yield* writes({
			"src/modules/notes/create.ts": `import { Effect, Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { notes } from "#modules/notes/model.ts";
import { NotesStore } from "#modules/notes/store.ts";

export const Create = command("create", {
	invalidates: () => [notes.list],
	payload: { title: Schema.String },
	run: ({ title }) => Effect.flatMap(NotesStore, (store) => store.insert(title)),
});
`,
			"src/modules/notes/list.ts": `import { query } from "@shivaedev/contract/operation.ts";
import { notes } from "#modules/notes/model.ts";
import { NotesStore } from "#modules/notes/store.ts";

export const List = query("list", {
	reads: () => [notes.list],
	*run() {
		const store = yield* NotesStore;
		return yield* store.everyNote();
	},
});
`,
		});

		const { problems } = yield* generates();
		yield* outcomes([
			[
				"the operation whose run is an arrow",
				problems.find((problem) => problem.startsWith("notes.create:")),
				"notes.create: run is not a generator method; write it as *run(payload) { ... } and yield* the effects it needs",
			],
			[
				"the mistake in the other operation",
				problems.filter((problem) => problem.includes("TS2339")).map((problem) => problem.split(" on type")[0]),
				["src/modules/notes/list.ts:9: error TS2339: Property 'everyNote' does not exist"],
			],
			[
				"what follows from a mistake before the mistake",
				problems.slice(problems.findIndex((problem) => problem.startsWith("notes."))).filter((problem) => problem.includes("error TS")),
				[],
			],
		]);
	},
);
