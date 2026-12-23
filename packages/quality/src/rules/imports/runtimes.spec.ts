import { importsRuntime } from "#rules/imports/runtime.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const CLUB = {
	".gitignore": "node_modules/\napps/*/src/generated/\n",
	"apps/web/package.json": '{ "name": "@club/web", "type": "module", "imports": { "#*": "./src/*" }, "bin": "./dist/server/main.js" }',
	"apps/web/script/seed.ts": `import { readFile } from "node:fs/promises";
import { database } from "#server/database.ts";

export const seed = [readFile, database];
`,
	"apps/web/src/client/page.tsx": `import { readFile } from "node:fs/promises"; // reported: Client code imports Node built-in through "node:fs/promises". Move runtime-dependent code into src/client/ or src/server/ and keep shared code independent of both runtimes.
import { join } from "path"; // reported
import type { Row } from "#server/database.ts"; // reported: Client code imports server code through "#server/database.ts".
import { seed } from "../../script/seed.ts"; // reported
import { Notes } from "#modules/notes/Notes.ts"; // reported: Client code imports a defined module, which is server code, through "#modules/notes/Notes.ts". Import the module's generated client from its generated folder instead; it holds no server code.
import { NotesClient } from "#generated/modules/notes/Notes.ts";
import { MembersClient } from "#generated/modules/members/Members.ts"; // reported: Client code reaches server code through "#generated/modules/members/Members.ts", which git ignores: apps/web/src/generated/modules/members/Members.ts -> apps/web/src/modules/members/server/table.ts. Move runtime-dependent code into src/client/ or src/server/ and keep shared code independent of both runtimes.
import { listen } from "@club/host/listen.ts"; // reported
import { report } from "@club/cli/report.ts"; // reported
import { greet } from "@club/words/greet.ts";
import { Button } from "@club/ui/Button.ts";
import { titleOf } from "#title.ts";

export const page = [readFile, join, seed, Notes, NotesClient, MembersClient, listen, report, greet, Button, titleOf, window.name] satisfies Row[];
`,
	"apps/web/src/generated/modules/members/Members.ts": `import { table } from "../../../modules/members/server/table.ts";

export const MembersClient = table;
`,
	"apps/web/src/generated/modules/notes/Notes.ts": `import type { Notes } from "../../../modules/notes/Notes.ts";

export const NotesClient = {} as typeof Notes;
`,
	"apps/web/src/modules/admin/users/client/list.ts": `import { users } from "#modules/admin/users/server/users.ts"; // reported

export const list = users;
`,
	"apps/web/src/modules/admin/users/server/users.ts": 'export { readFile as users } from "node:fs/promises";\n',
	"apps/web/src/modules/members/client/list.ts": `import { table } from "#modules/members/server/table.ts"; // reported

export const list = [table, document.title];
`,
	"apps/web/src/modules/members/names.ts": `import { list } from "#modules/members/client/list.ts"; // reported: Shared code imports client code through
import { users } from "#modules/admin/users/server/users.ts"; // reported

export const names = [list, users];
`,
	"apps/web/src/modules/members/server/table.ts": `import { names } from "#modules/members/names.ts";

export const table = names;
`,
	"apps/web/src/modules/notes/Notes.ts": `import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { database } from "#server/database.ts";

export const Notes = defineModule({ name: "notes", operations: [database] });
`,
	"apps/web/src/server/database.ts": `import { NodeFileSystem, type NodeServices } from "@effect/platform-node"; // reported: The @effect/platform-node barrel loads optional integrations such as redis. Import module subpaths instead: \`import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem"\`.
import type { NodeHttpServer } from "@effect/platform-node";
import * as NodePath from "@effect/platform-node/NodePath";
import { NodeRuntime, NodeSocket as Socket } from "@effect/platform-node"; // reported: The @effect/platform-node barrel loads optional integrations such as redis. Import module subpaths instead: \`import * as NodeRuntime from "@effect/platform-node/NodeRuntime"\`; \`import * as NodeSocket from "@effect/platform-node/NodeSocket"\`.
import { titleOf } from "#title.ts";

export type Row = NodeHttpServer.Options | NodeServices.NodeServices;
export const database = [NodeFileSystem, NodePath, NodeRuntime, Socket, titleOf];
`,
	"apps/web/src/server/files.ts": `import * as NodePlatform from "@effect/platform-node"; // reported: The @effect/platform-node barrel loads optional integrations such as redis. Import module subpaths instead: \`import * as NodeServices from "@effect/platform-node/NodeServices"\`.
export { NodePath } from "@effect/platform-node"; // reported
export type { NodeStream } from "@effect/platform-node";

export const files = [NodePlatform, () => import("@effect/platform-node")]; // reported
`,
	"apps/web/src/test-support/openPage.ts": `import { NodeServices } from "@effect/platform-node";
import { page } from "#client/page.tsx";
import { database } from "#server/database.ts";

export const openPage = [NodeServices, page, database, document];
`,
	"apps/web/src/title.ts": `import type { ModuleOperation } from "@shivaedev/contract/defineModule.ts";
import { DefinedModule } from "@shivaedev/contract/defineModule.ts";
import type { Page } from "#client/page.tsx"; // reported

const history: string[] = [];
export const load = () => import("node:fs/promises"); // reported: Shared code imports Node built-in through
export const titleOf = (location: string, frame: Window): Page => [location, history, frame.document, fetch, new URL(location)];
export const width = window.innerWidth; // reported: Shared code uses browser global "window". Move browser-dependent code into src/client/ or pass the value into shared code.
export const saved = globalThis.localStorage; // reported
export const draft = sessionStorage; // reported
export const agent = navigator.userAgent; // reported
export type Shown = typeof document;
export interface Shell extends HTMLElement {
	readonly operation: ModuleOperation | DefinedModule;
}
`,
	"apps/web/vitest.config.ts": `import { join } from "node:path";
import { page } from "./src/client/page.tsx";

export default { root: join("src"), page };
`,
	"package.json": '{ "name": "club", "private": true, "workspaces": ["apps/*", "packages/*"] }',
	"packages/cli/package.json": '{ "name": "@club/cli", "bin": { "club": "./src/report.ts" }, "exports": { "./*": "./src/*" } }',
	"packages/cli/src/report.ts": 'export { writeFile as report } from "node:fs/promises";\n',
	"packages/host/package.json": '{ "name": "@club/host", "exports": { "./*": "./src/*" }, "quality": { "runtime": "server" } }',
	"packages/host/src/listen.ts": 'export { createServer as listen } from "node:http";\n',
	"packages/mail/package.json": `{ "name": "@club/mail", "quality": { "runtime": "server" } } // reported: "quality.runtime" declares the whole package server code, but it also has src/client/. Keep one convention: remove the declaration and classify code by runtime folders, or move the code out of the runtime folders.
`,
	"packages/mail/src/client/preview.ts": `import { createServer } from "node:http"; // reported

export const preview = createServer;
`,
	"packages/ui/package.json": '{ "name": "@club/ui", "exports": { "./*": "./src/*" }, "quality": { "runtime": "client" } }',
	"packages/ui/src/Button.ts": `import { join } from "node:path"; // reported: Client code imports Node built-in
import { release } from "../../../script/release.ts"; // reported

export const Button = [join, release, document.title];
`,
	"packages/words/package.json": `{ "name": "@club/words", "exports": { "./*": "./src/*" }, "quality": { "runtime": "edge" } } // reported: "quality.runtime" is "edge". Declare "client" or "server" for a package whose code runs in one runtime, or remove the field and use src/client/ and src/server/.
`,
	"packages/words/src/greet.ts": `import { hostname } from "node:os";

export const greet = [hostname, window.name];
`,
	"script/release.ts": "export const release = 1;\n",
};

ruleStory.it(
	"browser code never pulls in server code, and shared code runs in both",
	[
		repositoryShows(CLUB),
		repositoryLinks("node_modules/@club/cli", "../../packages/cli"),
		repositoryLinks("node_modules/@club/host", "../../packages/host"),
		repositoryLinks("node_modules/@club/ui", "../../packages/ui"),
		repositoryLinks("node_modules/@club/words", "../../packages/words"),
	],
	function* ({ check, marked }) {
		yield* check(importsRuntime);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(CLUB));
	},
);
