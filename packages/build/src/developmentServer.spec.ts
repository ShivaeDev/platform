import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	ANNOTATED_REGISTRATION,
	NOTES_CLIENT_MODULE,
	NOTES_REGISTRATION,
	PAGE_USING_TAGS,
	SCREEN_USING_SERVER_CODE,
	TAGS_MODULE,
} from "#test/authorFiles.ts";
import { successOf } from "#test/generatedText.ts";
import { listReturnsMap, notesApplication, notesPage, project, RETURNS_A_MAP, RETURNS_NOTES } from "#test/project.ts";

const NOTES = "src/generated/modules/notes/notes.ts";
const LIST = "src/modules/notes/list.ts";
const SHARED = "src/modules/notes/shared.ts";
const PAGE = "src/client/main.ts";
const REFUSAL =
	"notes.list: run returns Map<number, ListedNote> at success, which has no exact wire form; return a plain object, an array or a string-keyed record";

project.it(
	"the dev server follows its author without a restart: a new field, a new module, a registration and a client module reach the browser's generated files, and its compiler ends with it",
	[notesApplication, notesPage],
	function* ({
		browserLoadsThePage,
		browserReceives,
		edits,
		generatedFile,
		listRewritten,
		moduleGraphEntry,
		startsTheDevServer,
		stopsTheDevServer,
		writes,
	}) {
		yield* outcomes([
			["the dev server", () => startsTheDevServer(), "started"],
			["the page", () => browserLoadsThePage(), "loaded"],
			["the page's script in Vite", () => moduleGraphEntry(PAGE), "transformed"],
		]);

		yield* edits(LIST, "readonly createdAt: Date;", "readonly createdAt: Date;\n\treadonly archived: boolean;");
		yield* outcomes([
			["the browser", () => browserReceives(), { reloadAfter: LIST }],
			[
				"list's success",
				() => Effect.map(generatedFile(NOTES), (text) => successOf(text, "list")),
				expect.stringContaining("archived: Schema.Boolean"),
			],
			["the page's script in Vite", () => moduleGraphEntry(PAGE), "invalidated"],
		]);

		yield* writes({ "src/modules/tags/tags.ts": "" });
		yield* writes(PAGE_USING_TAGS);
		yield* outcomes([
			["the browser", () => browserReceives(), { reloadAfter: PAGE }],
			["the page", () => browserLoadsThePage(), "failed"],
			["the browser", () => browserReceives(), { overlay: expect.stringContaining('Failed to resolve import "#generated/modules/tags/tags.ts"') }],
		]);
		yield* writes(TAGS_MODULE);
		yield* outcomes([
			["the browser", () => browserReceives(), { reloadAfter: "src/modules/tags/tags.ts" }],
			["the page", () => browserLoadsThePage(), "loaded"],
		]);

		yield* writes(NOTES_REGISTRATION);
		expect(yield* listRewritten("server")).toContain(
			"export const modules = [\n\tnotesRegistration,\n\t{ module: Notes },\n\t{ module: Tags },\n] as const;\n",
		);
		yield* writes(NOTES_CLIENT_MODULE);
		yield* outcomes([
			["the client's module list", () => listRewritten("client"), expect.stringContaining("export const modules = [\n\tnotesModule,\n] as const;\n")],
			["the dev server that stops", () => stopsTheDevServer(), { compilersEnded: 1 }],
		]);
	},
);

project.it(
	"while the dev server runs, a refused operation or registration shows in the terminal and over the page, the last client stays, and the repair reloads the page",
	[notesApplication, notesPage],
	function* ({ browserLoadsThePage, browserReceives, edits, generatedFile, startsTheDevServer, terminalErrors, writes }) {
		yield* startsTheDevServer();
		yield* browserLoadsThePage();
		const before = yield* generatedFile(NOTES);

		yield* edits(LIST, RETURNS_NOTES, RETURNS_A_MAP);
		yield* outcomes([
			["the browser", () => browserReceives(), { overlay: REFUSAL }],
			["the terminal", () => terminalErrors(), [REFUSAL]],
			["the generated client", () => generatedFile(NOTES), before],
		]);
		yield* edits(LIST, RETURNS_A_MAP, RETURNS_NOTES);
		expect(yield* browserReceives()).toStrictEqual({ reloadAfter: LIST });

		yield* writes(ANNOTATED_REGISTRATION);
		const refusal =
			"src/modules/notes/server/registration.ts: notesRegistration is typed as AppModule, which leaves it out of the server's module list and loses its module's services; write `satisfies AppModule` after its object instead";
		yield* outcomes([
			["the browser", () => browserReceives(), { overlay: refusal }],
			["the terminal", () => terminalErrors(), [REFUSAL, refusal]],
		]);
	},
);

project.it(
	"the dev server does not start while the generator refuses a module, and says why",
	[notesApplication, notesPage, listReturnsMap],
	function* ({ startsTheDevServer }) {
		const started = yield* startsTheDevServer();

		expect(started).toStrictEqual({ failed: expect.stringContaining(REFUSAL) });
	},
);

project.it(
	"an operation that extends a type from a file its author writes next shows the missing import over the page, and the file alone brings its field to the browser's client",
	[notesApplication, notesPage],
	function* ({ browserLoadsThePage, browserReceives, edits, generatedFile, savesThroughDraft, startsTheDevServer }) {
		yield* startsTheDevServer();
		yield* browserLoadsThePage();

		yield* edits(LIST, "interface ListedNote {", 'import type { Shared } from "#modules/notes/shared.ts";\n\ninterface ListedNote extends Shared {');
		expect(yield* browserReceives()).toStrictEqual({
			overlay: `${LIST}: imports from "#modules/notes/shared.ts", which resolves to nothing; write that file or correct the import`,
		});

		yield* savesThroughDraft(SHARED, "export interface Shared {\n\treadonly sharedBy: string;\n}\n");
		yield* outcomes([
			["the browser", () => browserReceives(), { reloadAfter: SHARED }],
			[
				"list's success",
				() => Effect.map(generatedFile(NOTES), (text) => successOf(text, "list")),
				expect.stringContaining("sharedBy: Schema.String"),
			],
		]);
	},
);

project.it(
	"a page that imports a module, an operation or a file under server/ shows over it which file that is and how the page reaches it",
	[notesApplication, notesPage],
	function* ({ browserLoads, browserReceives, startsTheDevServer, writes }) {
		yield* writes(SCREEN_USING_SERVER_CODE);
		yield* startsTheDevServer();
		yield* outcomes([
			["the page", () => browserLoads(PAGE), "loaded"],
			["the screen", () => browserLoads("src/screens/notes.ts"), "loaded"],
		]);

		for (const [file, reason] of [
			["src/modules/notes/notes.ts", "a module file: it calls defineModule"],
			[LIST, "an operation file: it defines a query or a command"],
			["src/server/session.ts", "under a server/ folder"],
		] as const) {
			yield* outcomes([
				[file, () => browserLoads(file), "failed"],
				[
					"the browser",
					() => browserReceives(),
					{
						overlay: expect.stringContaining(
							`${file} is ${reason}. The import chain from the client entry:\n  ${PAGE}\n  → src/screens/notes.ts\n  → ${file}\n`,
						),
					},
				],
			]);
		}
	},
);
