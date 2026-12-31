import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserPage, listReturnsMap, notesApplication, pageWithScreens, project, serverCodePage, solutionTsconfig } from "#test/project.ts";
import { serverCodeReached } from "#test/serverCodeReached.ts";

const NOTES = "src/generated/modules/notes/notes.ts";
const ENTRY = "src/client/index.html → src/client/main.ts";

project.it(
	"vite build generates the notes client before it bundles a page that uses it, clientApp, a stream-only contract, a workspace package and a dependency's browser and module entries",
	[notesApplication(), browserPage()],
	function* ({ builds, bundledDependencyEntries, generatedFile }) {
		expect(yield* generatedFile(NOTES)).toBe("missing");

		yield* outcomes([
			["vite build", () => builds(), "built"],
			["the generated client", () => generatedFile(NOTES), expect.stringContaining("export const Notes = clientContract(")],
			["the dependency's bundled entries", () => bundledDependencyEntries(), ["the browser entry", "the module entry"]],
		]);
	},
);

project.it(
	"after a deployment that changes only the app, a browser fetches the app's script again but no library, and a lazy page's library waits for its page",
	[notesApplication(), browserPage()],
	function* ({ builds, builtScriptWith, edits }) {
		yield* builds();
		const library = yield* builtScriptWith("the browser entry");
		const app = yield* builtScriptWith("total([1, 2])");
		yield* edits("src/client.ts", "total([1, 2])", "total([1, 2, 3])");

		yield* outcomes([
			["vite build", () => builds(), "built"],
			["the library's script", () => builtScriptWith("the browser entry"), library],
			["the app's script", () => builtScriptWith("total([1, 2, 3])"), expect.not.stringMatching(`^(${app}|${library})$`)],
			["the lazy page's library", () => builtScriptWith("the lazy entry"), expect.not.stringMatching(`^${library}$`)],
		]);
	},
);

project.it(
	"what several screens share is one file, apart from the first page's code",
	[notesApplication(), pageWithScreens()],
	function* ({ builds, builtScriptWith }) {
		yield* builds();
		const shared = yield* builtScriptWith("the clock");

		yield* outcomes([
			["the clock's script", () => builtScriptWith("the clock"), expect.stringMatching(/^shared-[^,]+$/u)],
			["the chart's script", () => builtScriptWith("the chart"), shared],
			["the heading's script", () => builtScriptWith("the heading"), expect.not.stringMatching(`,|^${shared}$`)],
		]);
	},
);

project.it(
	"vite build puts a brotli copy beside each script for the host to send, and none into an installed app",
	[notesApplication(), browserPage()],
	function* ({ brotliCopies, builds }) {
		yield* outcomes([
			["vite build", () => builds(), "built"],
			["its copies", () => brotliCopies(), ["the same file"]],
			["the installed app's build", () => builds("native"), "built"],
			["its copies", () => brotliCopies(), ["none"]],
		]);
	},
);

project.it(
	"vite build leaves a map to the app's source files beside the app's script, without their text, and none for libraries or in an installed app",
	[notesApplication(), browserPage()],
	function* ({ builds, mappedSources }) {
		yield* outcomes([
			["vite build", () => builds(), "built"],
			["the maps", () => mappedSources(), { sources: expect.arrayContaining(["src/client.ts"]), text: "left out" }],
			["the installed app's build", () => builds("native"), "built"],
			["its maps", () => mappedSources(), { sources: [], text: "left out" }],
		]);
	},
);

project.it(
	"vite build fails when the browser reaches server code, and names each piece of it with the import chain that leads there",
	[notesApplication(), serverCodePage()],
	function* ({ builds }) {
		const built = yield* builds();

		yield* outcomes([
			[
				"the server code it names",
				serverCodeReached(built),
				[
					`effect/dist/sql/index.js is Effect's SQL client, effect/sql: ${ENTRY} → effect/dist/sql/index.js`,
					`node:fs is a Node builtin: ${ENTRY} → node:fs`,
					`packages/accounts/src/accounts.ts is a module file: it calls defineModule: ${ENTRY} → packages/accounts/src/accounts.ts`,
					`packages/accounts/src/contract.ts is an operation file: it defines a query or a command: ${ENTRY} → packages/accounts/src/contract.ts`,
					`effect/dist/sql/SqlClient.js is Effect's SQL client, effect/sql: ${ENTRY} → packages/accounts/src/repository.ts → effect/dist/sql/SqlClient.js`,
					`src/modules/billing/dynamic.ts is an operation file: it defines a query or a command: ${ENTRY} → src/modules/billing/dynamic.ts`,
					`src/modules/billing/named.ts is an operation file: it defines a query or a command: ${ENTRY} → src/modules/billing/named.ts`,
					`src/modules/billing/namespace.ts is an operation file: it defines a query or a command: ${ENTRY} → src/modules/billing/namespace.ts`,
					`src/modules/billing/required.cjs is an operation file: it defines a query or a command: ${ENTRY} → src/modules/billing/required.cjs`,
					`src/modules/notes/list.ts is an operation file: it defines a query or a command: ${ENTRY} → src/modules/notes/list.ts`,
					`src/server/session.ts is under a server/ folder: ${ENTRY} → src/server/session.ts`,
					`src/modules/billing/reexportsAll.ts is an operation file: it defines a query or a command: ${ENTRY} → src/modules/billing/throughAll.ts → src/modules/billing/reexportsAll.ts`,
					`src/modules/billing/reexportsQuery.ts is an operation file: it defines a query or a command: ${ENTRY} → src/modules/billing/throughQuery.ts → src/modules/billing/reexportsQuery.ts`,
					`src/modules/notes/notes.ts is a module file: it calls defineModule: ${ENTRY} → src/screens/notes.ts → src/modules/notes/notes.ts`,
					`effect/dist/sql/SqlClient.js is Effect's SQL client, effect/sql: ${ENTRY} → src/screens/notes.ts → src/screens/list.ts → src/data/notes.ts → src/data/repository.ts → effect/dist/sql/SqlClient.js`,
				],
			],
			[
				"vite build",
				built,
				{ failed: expect.stringContaining("The browser reaches a defined module through its generated client in src/generated") },
			],
		]);
	},
);

project.it(
	"vite build stops when the generator refuses a module, with the generator's message",
	[notesApplication(), listReturnsMap()],
	function* ({ builds }) {
		const built = yield* builds();

		expect(built).toStrictEqual({
			failed: expect.stringContaining("notes.list: run returns Map<number, ListedNote> at success, which has no exact wire form"),
		});
	},
);

project.it(
	"vite build refuses a tsconfig.json that only references other projects, saying where to run instead of finding no module",
	[notesApplication(), solutionTsconfig()],
	function* ({ builds, generatedFile }) {
		const built = yield* builds();

		yield* outcomes([
			[
				"vite build",
				built,
				{
					failed: expect.stringContaining(
						"tsconfig.json holds no files of its own, only references to other projects, so no module can be found; run from the package that holds the modules, or give that package a tsconfig.json that includes them",
					),
				},
			],
			["the generated client", () => generatedFile(NOTES), "missing"],
		]);
	},
);
