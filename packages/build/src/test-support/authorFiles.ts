import { pageLoading } from "#test/browserPages.ts";

const REGISTRATION = `import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { Notes } from "#modules/notes/notes.ts";
`;

// The page in src/client, and the files its author adds while the dev server runs.
export const NOTES_PAGE: Readonly<Record<string, string>> = {
	"src/client/index.html": pageLoading("/main.ts"),
	"src/client/main.ts": `import { Notes } from "#generated/modules/notes/notes.ts";

console.log(Notes);
`,
};

export const PAGE_USING_TAGS: Readonly<Record<string, string>> = {
	"src/client/main.ts": `import { Notes } from "#generated/modules/notes/notes.ts";
import { Tags } from "#generated/modules/tags/tags.ts";

console.log(Notes, Tags);
`,
};

// A screen that imports the server's code: a module, an operation and a file under server/.
export const SCREEN_USING_SERVER_CODE: Readonly<Record<string, string>> = {
	"src/client/main.ts": `import { screen } from "#screens/notes.ts";

console.log(screen);
`,
	"src/screens/notes.ts": `import { List } from "#modules/notes/list.ts";
import { Notes } from "#modules/notes/notes.ts";
import { sessionCookie } from "#server/session.ts";

export const screen = [List, Notes, sessionCookie];
`,
	"src/server/session.ts": `export const sessionCookie = "session";
`,
};

export const TAGS_MODULE: Readonly<Record<string, string>> = {
	"src/modules/tags/tags.ts": `import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { tagsWire } from "#generated/modules/tags/tags.ts";

const Names = query("names", {
	*run() {
		return ["inbox", "later"];
	},
});

export const Tags = defineModule({ name: "tags", operations: [Names], wire: tagsWire });
`,
};

export const NOTES_REGISTRATION: Readonly<Record<string, string>> = {
	"src/modules/notes/server/registration.ts": `${REGISTRATION}
export const notesRegistration = { module: Notes, services: Notes.layer } satisfies AppModule;
`,
};

export const ANNOTATED_REGISTRATION: Readonly<Record<string, string>> = {
	"src/modules/notes/server/registration.ts": `${REGISTRATION}
export const notesRegistration: AppModule = { module: Notes, services: Notes.layer };
`,
};

export const NOTES_CLIENT_MODULE: Readonly<Record<string, string>> = {
	"src/modules/notes/client/module.tsx": `import { clientModule } from "@shivaedev/react/client/module.ts";
import { Notes } from "#generated/modules/notes/notes.ts";

export const notesModule = clientModule({ notes: Notes }, () => ({}));
`,
};

export const NOTES_TEST: Readonly<Record<string, string>> = {
	".env.local": "NOTES_GREETING=hello\n",
	"src/client/notes.dom.test.ts": `import { expect, test } from "vitest";
import { contract } from "@shivaedev/contract/contract.ts";

test("a DOM test renders what a Platform package gives it", () => {
	document.body.textContent = contract("notes", {}).declaration.name;
	expect(document.body.textContent).toBe("notes");
});
`,
	"src/client/notes.slow.test.ts": `import { test } from "vitest";

test("a slow test runs only when it is asked for", () => {});
`,
	"src/client/notes.test.ts": `import { expect, test } from "vitest";
import { notesWire } from "#generated/modules/notes/notes.ts";

test("the generated notes wire lists the module's operations", () => {
	expect(Object.keys(notesWire)).toContain("list");
});

test("a test reads what .env.local sets", () => {
	expect(process.env.NOTES_GREETING).toBe("hello");
});
`,
	"vitest.client.config.mjs": `import { appTestConfig } from "@shivaedev/build/adapters/appTestConfig.ts";

export default { ...appTestConfig(["@shivaedev/source"]), root: "src/client" };
`,
	"vitest.config.mjs": `import { appTestConfig } from "@shivaedev/build/adapters/appTestConfig.ts";

export default appTestConfig(["@shivaedev/source"]);
`,
};
