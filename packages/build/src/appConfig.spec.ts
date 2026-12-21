import { expect } from "vitest";
import {
	billingContractImporting,
	generatedOnce,
	notesApplication,
	notesTestThroughTheAppConfig,
	pageImporting,
	pageImportingConditionalDependency,
	pageImportingOldForm,
	pageImportingOperations,
	testImportingModuleEntry,
	vite,
} from "#test/vite.ts";

vite.it(
	"an application's vite build through appViteConfig fails when its page reaches server code",
	[notesApplication(), generatedOnce(), pageImporting("a file under a server folder")],
	function* ({ buildsWithTheAppConfig }) {
		const built = yield* buildsWithTheAppConfig();

		expect(built).toStrictEqual({
			failed: expect.stringContaining("Server code reached the browser bundle: src/server/session.ts is under a server/ folder"),
		});
	},
);

for (const entry of ["src/modules/billing", "src/modules/bill*"]) {
	vite.it(
		`an application that lists ${entry} in oldFormFolders builds while its page imports the old-form contract of the billing folder`,
		[notesApplication(), generatedOnce(), pageImportingOldForm("the old-form contract of the billing folder")],
		function* ({ buildsWithTheAppConfig }) {
			const built = yield* buildsWithTheAppConfig({ oldFormFolders: [entry] });

			expect(built).toBe("built");
		},
	);
}

vite.it(
	"an old-form contract in a folder that oldFormFolders does not list still fails the build as an operation file",
	[notesApplication(), generatedOnce(), pageImportingOldForm("the old-form contracts of the billing and archive folders")],
	function* ({ buildsWithTheAppConfig }) {
		const built = yield* buildsWithTheAppConfig({ oldFormFolders: ["src/modules/billing"] });

		expect(built).toStrictEqual({
			failed: expect.stringContaining(
				"Server code reached the browser bundle: src/modules/archive/contract.ts is an operation file: it defines a query or a command. The import chain from the client entry:\n  index.html\n  → src/client.ts\n  → src/modules/archive/contract.ts\n",
			),
		});
	},
);

const REACHED_THROUGH_BILLING = [
	["a file under a server folder", "src/server/session.ts is under a server/ folder", "src/server/session.ts"],
	["a Node builtin", "node:fs is a Node builtin", "node:fs"],
	[
		"an operation file of the defined notes module",
		"src/modules/notes/list.ts is an operation file: it defines a query or a command",
		"src/modules/notes/list.ts",
	],
	["effect/sql", "effect/dist/sql/index.js is Effect's SQL client, effect/sql", "effect/dist/sql/index.js"],
] as const;

for (const [kind, end, last] of REACHED_THROUGH_BILLING) {
	vite.it(
		`the build still fails when a contract in a folder listed in oldFormFolders imports ${kind}, printing the chain through the contract`,
		[notesApplication(), generatedOnce(), billingContractImporting(kind)],
		function* ({ buildsWithTheAppConfig }) {
			const built = yield* buildsWithTheAppConfig({ oldFormFolders: ["src/modules/billing"] });

			expect(built).toStrictEqual({
				failed: expect.stringContaining(
					`Server code reached the browser bundle: ${end}. The import chain from the client entry:\n  index.html\n  → src/client.ts\n  → src/modules/billing/contract.ts\n  → ${last}\n`,
				),
			});
		},
	);
}

vite.it(
	"an oldFormFolders entry fails the build, naming the entry, once the page imports no old-form contract from its folder",
	[notesApplication(), generatedOnce()],
	function* ({ buildsWithTheAppConfig }) {
		const built = yield* buildsWithTheAppConfig({ oldFormFolders: ["src/modules/billing"] });

		expect(built).toStrictEqual({
			failed: expect.stringContaining(
				"oldFormFolders lists folders from which the browser bundle imports no old-form contract or operation file:\n  src/modules/billing\nRemove each entry: the bundle check then covers its folder like the rest of the application.",
			),
		});
	},
);

vite.it(
	"an oldFormFolders entry fails the build, naming the entry, when its folder holds only a contract that lists streams",
	[notesApplication(), generatedOnce(), pageImportingOperations("a contract that imports only stream from operation.ts")],
	function* ({ buildsWithTheAppConfig }) {
		const built = yield* buildsWithTheAppConfig({ oldFormFolders: ["src/modules/ticks"] });

		expect(built).toStrictEqual({
			failed: expect.stringContaining(
				"oldFormFolders lists folders from which the browser bundle imports no old-form contract or operation file:\n  src/modules/ticks\nRemove each entry: the bundle check then covers its folder like the rest of the application.",
			),
		});
	},
);

vite.it(
	"an application's vite build through appViteConfig generates the notes client its page imports",
	[notesApplication()],
	function* ({ buildsWithTheAppConfig, generatedFile }) {
		const built = yield* buildsWithTheAppConfig();

		expect(built).toBe("built");
		expect(yield* generatedFile("src/generated/modules/notes/notes.ts")).toContain("export const Notes = clientContract(");
	},
);

vite.it(
	"vitest through appTestConfig generates the notes wire before the test file that imports it loads",
	[notesApplication(), notesTestThroughTheAppConfig()],
	function* ({ runsVitest }) {
		const run = yield* runsVitest();

		expect(run).toStrictEqual({ ran: { "the generated notes wire lists the module's operations": "passed" } });
	},
);

vite.it(
	"an application's browser bundle through appViteConfig takes a dependency's browser and module entries over its default entry",
	[notesApplication(), generatedOnce(), pageImportingConditionalDependency()],
	function* ({ bundledEntries }) {
		const entries = yield* bundledEntries();

		expect(entries).toStrictEqual(["the browser entry", "the module entry"]);
	},
);

vite.it(
	"a test through appTestConfig imports the module entry of the application's own subpath over its default entry",
	[notesApplication(), testImportingModuleEntry()],
	function* ({ runsVitest }) {
		const run = yield* runsVitest();

		expect(run).toStrictEqual({ ran: { "the test imported the module entry": "passed" } });
	},
);
