import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { markedLines } from "#test/markedLines.ts";
import { secondErrors } from "#test/secondErrors.ts";

const RUN = "Run the process with runCommand or commandOutput from @shivaedev/command/runCommand.ts";
const BOUNDARY = "Remove the wrapping, build the handlers with rpcHandlers from @shivaedev/server/rpcHandlers.ts";
const HANDLERS = "Use rpcHandlers(group, handlers) from @shivaedev/server/rpcHandlers.ts, or mcpTools(toolkit, handlers)";
const SHARED_TAG = "Import the class of that name from @shivaedev/errors/taxonomy.ts";
const OLD_FORM = "Write each operation as payload plus *run and list the operations in a defineModule";
const MODULE_LEVEL = "Move it to module level and pass what it reads as props or arguments.";

const REFUSED = [
	{ line: 'import { spawn } from "node:child_process";', message: RUN, path: "src/adapters/spawn.ts" },
	{ line: 'import { ChildProcess } from "effect/process";', message: RUN, path: "src/test-support/command.ts" },
	{ line: 'import * as ChildProcess from "effect/process/ChildProcess";', message: RUN, path: "src/commandModule.ts" },
	{ line: 'import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts";', message: BOUNDARY, path: "src/server/errors.ts" },
	{ line: 'import { hostBoundary } from "@shivaedev/server/hostBoundary.ts";', message: BOUNDARY, path: "src/server/boundary.ts" },
	{ line: "export const handlers = Notes.toLayer(Notes.of({ list }));", message: HANDLERS, path: "src/server/handlers.ts" },
	{
		line: 'export const cors = HttpMiddleware.cors({ allowedOrigins: ["*"] });',
		message: "Delete it: webHost answers CORS",
		path: "src/server/cors.ts",
	},
	{ line: 'const mode = Config.String("NODE_ENV");', message: "Yield isDeployment from @shivaedev/environment/deployment.ts", path: "src/mode.ts" },
	{
		line: 'const origin = Config.schema(Url, "PUBLIC_URL");',
		message: "Yield publicOrigin from @shivaedev/environment/publicOrigin.ts",
		path: "src/origin.ts",
	},
	{
		line: 'const url = Config.Redacted("ORDERS_TEST_DATABASE_URL");',
		message: "Use postgresTestUrl(name) from @shivaedev/test-sql/server/adapters/postgresTestUrl.ts",
		path: "src/test-support/database.ts",
	},
	{ line: "expect(orders).toEqual([]);", message: "put the expectation in the spec", path: "src/test-support/orders.ts" },
	{ line: 'class Gone extends Data.TaggedError("NotFound")<{ readonly id: string }> {}', message: SHARED_TAG, path: "src/test-support/gone.ts" },
	{ line: 'class Busy extends Schema.TaggedError<Busy>()("Conflict", {}) {}', message: SHARED_TAG, path: "src/server/adapters/busy.ts" },
	{ line: 'class Lost extends Data.TaggedError("NotFound") {}', message: SHARED_TAG, path: "packages/server/src/lost.ts" },
	{ line: 'export const Notes = contract("notes", { middleware: [Session], queries: [ListNotes] });', message: OLD_FORM, path: "src/notes.ts" },
	{ line: 'export const page = page({ contract: contract("stats", { commands: [Reset] }) });', message: OLD_FORM, path: "src/stats.ts" },
	{ line: "export function Page() { const Row = () => <li />; return <Row />; }", message: MODULE_LEVEL, path: "src/Page.tsx" },
	{ line: "export function useRows() { const useRow = () => 1; return useRow; }", message: MODULE_LEVEL, path: "src/useRows.ts" },
];

const ACCEPTED = [
	{ line: 'import { ChildProcessSpawner } from "effect/process";', path: "src/spawner.ts" },
	{ line: 'import { spawnSync } from "node:child_process";', path: "vite.config.ts" },
	{ line: "const answer = LanguageModel.generateText({ toolkit }); const tools = Tools.toLayer({ search });", path: "src/server/chat.ts" },
	{ line: "const help = AgUiServer.agent({ toolkit: Tools }); const answers = Tools.toLayer({ search });", path: "src/server/help.ts" },
	{ line: 'class Add extends Command.Service<Add>()("Add", {}) {\n\tstatic readonly layer = this.toLayer(add);\n}', path: "src/notes/AddNote.ts" },
	{ line: "const served = Notes.toLayer({ list });", path: "src/test-support/server.ts" },
	{ line: 'const url = Config.Redacted("DATABASE_URL");', path: "src/server/database.ts" },
	{ line: 'class Missing extends Schema.TaggedError<Missing>()("NoteMissing", {}) {}', path: "src/server/missing.ts" },
	{ line: 'const cors = HttpMiddleware.cors({ allowedOrigins: ["*"] });', path: "packages/server/src/cors.ts" },
	{ line: 'export const Feed = contract("feed", { streams: [Watch] });', path: "src/feed.ts" },
	{ line: 'export const Live = contract("platform.live", { queries: [Version] });', path: "src/live.ts" },
	{ line: 'export const Notes = contract("notes", { queries: [ListNotes] });', path: "src/generated/client/notes.ts" },
	{ line: 'export const Fake = contract("fake", { queries: [ListNotes] });', path: "src/test-support/fake.ts" },
	{ line: 'orders.it("ships", [], function* () { expect(yield* shipped()).toEqual([]); });', path: "src/test-support/shipping.ts" },
];

const OWNERS: ReadonlySet<string> = new Set(["lint/correctness/noComponentHookFactories", "lint/style/noRestrictedImports", "plugin"]);

biomeStory.it(
	"Quality's preset refuses a second path for a job the framework owns, and names what to write instead",
	[presetInstalled(), repositoryHas(secondErrors, ...[...REFUSED, ...ACCEPTED].map(({ line, path }) => ({ content: `${line}\n`, path })))],
	function* ({ checks, messages, reported }) {
		yield* checks();

		yield* outcomes([
			...REFUSED.map(({ line, message, path }) => [line, () => messages(path, OWNERS), [expect.stringContaining(message)]] as const),
			[
				"the tags that @shivaedev/errors owns",
				() => Effect.map(reported("plugin"), (all) => all.filter((line) => line.startsWith(secondErrors.path))),
				markedLines(secondErrors),
			],
			...ACCEPTED.map(({ line, path }) => [line, () => messages(path, OWNERS), []] as const),
		]);
	},
);
