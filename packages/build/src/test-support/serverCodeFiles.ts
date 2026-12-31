import { pageLoading } from "#test/browserPages.ts";

function contractTaking(imports: string, query: string): string {
	return `import { Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
${imports}

const List = ${query}("list", { reads: () => [], success: Schema.Array(Schema.String) });

export const Billing = contract("billing", { queries: [List] });
`;
}

// The ways a file can take query from operation.ts.
const BILLING = {
	"src/modules/billing/dynamic.ts": `export async function billingList() {
	const { query } = await import("@shivaedev/contract/operation.ts");
	return query("list", { reads: () => [] });
}
`,
	"src/modules/billing/named.ts": contractTaking('import { query } from "@shivaedev/contract/operation.ts";', "query"),
	"src/modules/billing/namespace.ts": contractTaking('import * as Operation from "@shivaedev/contract/operation.ts";', "Operation.query"),
	"src/modules/billing/reexportsAll.ts": `export * from "@shivaedev/contract/operation.ts";
`,
	"src/modules/billing/reexportsQuery.ts": `export { query } from "@shivaedev/contract/operation.ts";
`,
	"src/modules/billing/required.cjs": `const { query } = require("@shivaedev/contract/operation.ts");

exports.List = query("list", { reads: () => [] });
`,
	"src/modules/billing/throughAll.ts": contractTaking('import { query } from "#modules/billing/reexportsAll.ts";', "query"),
	"src/modules/billing/throughQuery.ts": contractTaking('import { query } from "#modules/billing/reexportsQuery.ts";', "query"),
};

const REPOSITORY_FOUR_IMPORTS_DEEP = {
	"src/data/notes.ts": `import { notesRepository } from "#data/repository.ts";

export const notesData = { repository: notesRepository };
`,
	"src/data/repository.ts": `import { SqlClient } from "effect/sql/SqlClient";

export const notesRepository = { client: SqlClient };
`,
	"src/screens/list.ts": `import { notesData } from "#data/notes.ts";

export const listScreen = { data: notesData };
`,
};

// A workspace package with a contract and an Effect of its own, as under pnpm when it depends on other versions of them than the application.
const WORKSPACE_PACKAGE = {
	"packages/accounts/node_modules/@shivaedev/contract/defineModule.ts": `export function defineModule(module) {
	return module;
}
`,
	"packages/accounts/node_modules/@shivaedev/contract/operation.ts": `export function command(name) {
	return { name };
}
`,
	"packages/accounts/node_modules/@shivaedev/contract/package.json": `{ "name": "@shivaedev/contract", "type": "module", "exports": { "./*.ts": "./*.ts" } }
`,
	"packages/accounts/node_modules/effect/dist/sql/index.js": `export * from "./SqlClient.js";
`,
	"packages/accounts/node_modules/effect/dist/sql/SqlClient.js": `export const SqlClient = "accounts' own effect/sql";
`,
	"packages/accounts/node_modules/effect/package.json": `{
	"name": "effect",
	"type": "module",
	"exports": { "./sql": "./dist/sql/index.js", "./sql/SqlClient": "./dist/sql/SqlClient.js" }
}
`,
	"packages/accounts/package.json": `{ "name": "@fixture/accounts", "type": "module", "exports": { "./*.ts": "./src/*.ts" } }
`,
	"packages/accounts/src/accounts.ts": `import { defineModule } from "@shivaedev/contract/defineModule.ts";

export const Accounts = defineModule({ name: "accounts", operations: [], wire: {} });
`,
	"packages/accounts/src/contract.ts": `import { command } from "@shivaedev/contract/operation.ts";

export const Totals = command("totals");
`,
	"packages/accounts/src/repository.ts": `import { SqlClient } from "effect/sql/SqlClient";

export const accountsRepository = { client: SqlClient };
`,
};

export function serverCodeFiles(): Readonly<Record<string, string>> {
	return {
		...BILLING,
		...REPOSITORY_FOUR_IMPORTS_DEEP,
		...WORKSPACE_PACKAGE,
		"src/client/index.html": pageLoading("/main.ts"),
		"src/client/main.ts": `import { Schema } from "effect";
import { readFileSync } from "node:fs";
import { SqlClient } from "effect/sql";
import { Accounts } from "@fixture/accounts/accounts.ts";
import { Totals } from "@fixture/accounts/contract.ts";
import { accountsRepository } from "@fixture/accounts/repository.ts";
import { billingList } from "#modules/billing/dynamic.ts";
import { Billing as Named } from "#modules/billing/named.ts";
import { Billing as Namespaced } from "#modules/billing/namespace.ts";
import { List as Required } from "#modules/billing/required.cjs";
import { Billing as ThroughAll } from "#modules/billing/throughAll.ts";
import { Billing as ThroughQuery } from "#modules/billing/throughQuery.ts";
import { List } from "#modules/notes/list.ts";
import { notesScreen } from "#screens/notes.ts";
import { sessionCookie } from "#server/session.ts";

console.log(Schema.String, readFileSync, SqlClient, Accounts, Totals, accountsRepository);
console.log(billingList, Named, Namespaced, Required, ThroughAll, ThroughQuery, List, notesScreen, sessionCookie);
`,
		"src/screens/notes.ts": `import { Notes } from "#modules/notes/notes.ts";
import { listScreen } from "#screens/list.ts";

export const notesScreen = { list: listScreen, module: Notes };
`,
		"src/server/session.ts": `export const sessionCookie = "session";
`,
	};
}
