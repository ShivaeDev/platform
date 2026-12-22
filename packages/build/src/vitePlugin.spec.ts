import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { successOf } from "#test/generatedText.ts";
import {
	generatedOnce,
	notesApplication,
	pageImporting,
	pageImportingOperations,
	pageImportingTheTagsClient,
	refusedModule,
	screenImportingTheModule,
	vite,
} from "#test/vite.ts";

const NOTES = "src/generated/modules/notes/notes.ts";

vite.it(
	"vite build generates the notes client before it bundles the page that imports it",
	[notesApplication()],
	function* ({ builds, generatedFile }) {
		expect(yield* generatedFile(NOTES)).toBe("missing");

		yield* outcomes([
			["vite build", () => builds(), "built"],
			["the generated client", () => generatedFile(NOTES), expect.stringContaining("export const Notes = clientContract(")],
		]);
	},
);

vite.it(
	"vite build fails when a screen imports the notes module, printing the chain from the page to the module file",
	[notesApplication(), generatedOnce(), screenImportingTheModule()],
	function* ({ builds }) {
		const built = yield* builds();

		expect(built).toStrictEqual({
			failed: expect.stringContaining(
				"Server code reached the browser bundle: src/modules/notes/notes.ts is a module file: it calls defineModule. The import chain from the client entry:\n  index.html\n  → src/client.ts\n  → src/screens/notes.ts\n  → src/modules/notes/notes.ts\n",
			),
		});
	},
);

const CHAIN_ENDS = [
	["a file under a server folder", "src/server/session.ts is under a server/ folder"],
	["a Node builtin", "node:fs is a Node builtin"],
	["an operation file", "src/modules/notes/list.ts is an operation file: it defines a query or a command"],
	["effect/sql", "effect/dist/sql/index.js is Effect's SQL client, effect/sql"],
] as const;

for (const [kind, end] of CHAIN_ENDS) {
	vite.it(
		`vite build fails when the page's script imports ${kind}, naming it at the end of the chain`,
		[notesApplication(), generatedOnce(), pageImporting(kind)],
		function* ({ builds }) {
			const built = yield* builds();

			expect(built).toStrictEqual({
				failed: expect.stringContaining(
					`Server code reached the browser bundle: ${end}. The import chain from the client entry:\n  index.html\n  → src/client.ts\n  → `,
				),
			});
		},
	);
}

for (const kind of ["Platform's deployUpdate", "a contract that imports only stream from operation.ts"] as const) {
	vite.it(
		`vite build bundles a page whose script imports ${kind}, since a contract that lists only streams is no operation file`,
		[notesApplication(), generatedOnce(), pageImportingOperations(kind)],
		function* ({ builds }) {
			const built = yield* builds();

			expect(built).toBe("built");
		},
	);
}

const TAKING_QUERY = [
	["a CommonJS contract that requires operation.ts", "src/modules/billing/contract.cjs"],
	["a contract that imports query from operation.ts", "src/modules/billing/contract.ts"],
	["a contract that imports operation.ts as a namespace", "src/modules/billing/contract.ts"],
	["a contract that imports operation.ts dynamically", "src/modules/billing/contract.ts"],
	[
		"a contract that takes query from a file re-exporting all of operation.ts",
		"src/modules/billing/contract.ts\n  → src/modules/billing/operations.ts",
	],
	[
		"a contract that takes query from a file re-exporting it from operation.ts",
		"src/modules/billing/contract.ts\n  → src/modules/billing/operations.ts",
	],
] as const;

for (const [kind, chain] of TAKING_QUERY) {
	vite.it(
		`vite build fails when the page's script imports ${kind}, naming the file that takes query as an operation file`,
		[notesApplication(), generatedOnce(), pageImportingOperations(kind)],
		function* ({ builds }) {
			const built = yield* builds();
			const file = chain.split("\n  → ").at(-1);

			expect(built).toStrictEqual({
				failed: expect.stringContaining(
					`Server code reached the browser bundle: ${file} is an operation file: it defines a query or a command. The import chain from the client entry:\n  index.html\n  → src/client.ts\n  → ${chain}\n`,
				),
			});
		},
	);
}

vite.it(
	"vite build fails, naming the module, when the bundle check cannot read a module that imports operation.ts",
	[notesApplication(), generatedOnce(), pageImportingOperations("a CommonJS contract that requires operation.ts and returns early at its top level")],
	function* ({ builds }) {
		const built = yield* builds();

		expect(built).toStrictEqual({
			failed: expect.stringContaining(
				"The bundle check cannot read src/modules/billing/contract.cjs, which imports @shivaedev/contract/operation.ts: ",
			),
		});
	},
);

vite.it("vite build stops on a refusal with the generator's message", [notesApplication(), refusedModule()], function* ({ builds }) {
	const built = yield* builds();

	expect(built).toStrictEqual({
		failed: expect.stringContaining(
			"refused.returnsMap: run returns Map<string, number> at success, which has no exact wire form; return a plain object, an array or a string-keyed record",
		),
	});
});

vite.it(
	"vite build fails when a repository deep behind the page imports effect/sql, though Effect's own index reaches effect/sql sooner",
	[notesApplication(), generatedOnce(), pageImporting("effect at its entry and, four imports deeper, a repository on effect/sql/SqlClient")],
	function* ({ builds }) {
		const built = yield* builds();

		expect(built).toStrictEqual({
			failed: expect.stringContaining(
				"Server code reached the browser bundle: effect/dist/sql/SqlClient.js is Effect's SQL client, effect/sql. The import chain from the client entry:\n  index.html\n  → src/client.ts\n  → src/screens/notes.ts\n  → src/screens/list.ts\n  → src/data/notes.ts\n  → src/data/repository.ts\n  → effect/dist/sql/SqlClient.js\n",
			),
		});
	},
);

vite.it(
	"in the dev server, a new field on list's return type rewrites the generated client, invalidates the page script that imports it and reloads the browser",
	[notesApplication(), generatedOnce()],
	function* ({ browserLoadsThePage, browserReceives, edits, generatedFile, moduleGraphEntry, startsTheDevServer }) {
		yield* startsTheDevServer();
		yield* browserLoadsThePage();
		expect(yield* moduleGraphEntry("src/client.ts")).toBe("transformed");

		yield* edits("src/modules/notes/list.ts", "readonly createdAt: Date;", "readonly createdAt: Date;\n\treadonly archived: boolean;");

		yield* outcomes([
			["the browser", () => browserReceives(), { reloadAfter: "src/modules/notes/list.ts" }],
			[
				"list's generated success",
				() => Effect.map(generatedFile(NOTES), (text) => successOf(text, "list")),
				expect.stringContaining("archived: Schema.Boolean"),
			],
			["src/client.ts in Vite's module graph", () => moduleGraphEntry("src/client.ts"), "invalidated"],
		]);
	},
);

vite.it(
	"in the dev server, a module file created while the page fails to resolve its generated client is generated without a restart, and the browser reloads a page that loads",
	[notesApplication(), generatedOnce(), pageImportingTheTagsClient()],
	function* ({ browserLoadsThePage, browserReceives, createsTheTagsModule, generatedFile, startsTheDevServer }) {
		yield* startsTheDevServer();
		yield* outcomes([
			["the page", () => browserLoadsThePage(), "failed"],
			["the browser", () => browserReceives(), { overlay: expect.stringContaining('Failed to resolve import "#generated/modules/tags/tags.ts"') }],
		]);

		yield* createsTheTagsModule();

		yield* outcomes([
			["the browser", () => browserReceives(), { reloadAfter: "src/modules/tags/tags.ts" }],
			[
				"the generated tags client",
				() => generatedFile("src/generated/modules/tags/tags.ts"),
				expect.stringContaining("export const Tags = clientContract("),
			],
			["the page, loaded again", () => browserLoadsThePage(), "loaded"],
		]);
	},
);

vite.it(
	"in the dev server, a return type the wire cannot carry shows the generator's refusal in the terminal and the error overlay and keeps the last generated client",
	[notesApplication(), generatedOnce()],
	function* ({ browserLoadsThePage, browserReceives, edits, generatedFile, startsTheDevServer, terminalErrors }) {
		yield* startsTheDevServer();
		yield* browserLoadsThePage();
		const before = yield* generatedFile(NOTES);

		yield* edits(
			"src/modules/notes/list.ts",
			"return listed(yield* store.rows);",
			"return new Map(listed(yield* store.rows).map((note) => [note.id, note]));",
		);

		const refusal =
			"notes.list: run returns Map<number, ListedNote> at success, which has no exact wire form; return a plain object, an array or a string-keyed record";
		yield* outcomes([
			["the browser", () => browserReceives(), { overlay: refusal }],
			["the terminal", () => terminalErrors(), [refusal]],
			["the generated client", () => generatedFile(NOTES), before],
		]);
	},
);

vite.it(
	"a dev server that stops, as when Vite restarts it after an edit to its config, ends the compiler it started",
	[notesApplication()],
	function* ({ startsTheDevServer, stopsTheDevServer }) {
		yield* startsTheDevServer();

		expect(yield* stopsTheDevServer()).toStrictEqual({ compilersEnded: 1 });
	},
);

vite.it(
	"the dev server does not start while the generator refuses a module, and says why",
	[notesApplication(), refusedModule()],
	function* ({ startsTheDevServer }) {
		const started = yield* startsTheDevServer();

		expect(started).toStrictEqual({
			failed: expect.stringContaining(
				"refused.returnsMap: run returns Map<string, number> at success, which has no exact wire form; return a plain object, an array or a string-keyed record",
			),
		});
	},
);

vite.it(
	"in the dev server, a registration created while it runs is added to the server's module list without a restart",
	[notesApplication(), generatedOnce()],
	function* ({ listRewritten, startsTheDevServer, writesTheNotesRegistration }) {
		yield* startsTheDevServer();

		yield* writesTheNotesRegistration("satisfies AppModule");

		expect(yield* listRewritten("server")).toContain(
			'import { notesRegistration } from "#modules/notes/server/registration.ts";\n\nexport const modules = [\n\tnotesRegistration,\n] as const;\n',
		);
	},
);

vite.it(
	"in the dev server, a client module created while it runs is added to the client's module list without a restart",
	[notesApplication(), generatedOnce()],
	function* ({ listRewritten, startsTheDevServer, writesTheNotesClientModule }) {
		yield* startsTheDevServer();

		yield* writesTheNotesClientModule();

		expect(yield* listRewritten("client")).toContain(
			'import { notesModule } from "#modules/notes/client/module.tsx";\n\nexport const modules = [\n\tnotesModule,\n] as const;\n',
		);
	},
);

vite.it(
	"in the dev server, a registration typed : AppModule shows the refusal naming its file in the terminal and the error overlay",
	[notesApplication(), generatedOnce()],
	function* ({ browserReceives, startsTheDevServer, terminalErrors, writesTheNotesRegistration }) {
		yield* startsTheDevServer();

		yield* writesTheNotesRegistration(": AppModule");

		const refusal =
			"src/modules/notes/server/registration.ts: notesRegistration is typed as AppModule, which leaves it out of the server's module list and loses its module's services; write `satisfies AppModule` after its object instead";
		yield* outcomes([
			["the browser", () => browserReceives(), { overlay: refusal }],
			["the terminal", () => terminalErrors(), [refusal]],
		]);
	},
);
