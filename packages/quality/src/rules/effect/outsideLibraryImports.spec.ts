import { adapterImports } from "#rules/effect/adapterImports.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const BUILTINS = 'import { readFile } from "node:fs/promises";\nimport os from "os";\n';

const SHOP = {
	"package.json": `{
	"name": "@demo/shop",
	"dependencies": { "@tanstack/react-query": "*", "effect": "*", "recharts": "*", "yaml": "*" },
	"optionalDependencies": { "shiki": "*" },
	"peerDependencies": { "vitest": "*" }
}`,
	"src/adapters/files.ts": BUILTINS,
	"src/appTestConfig.ts": 'import { defineConfig } from "vitest/config";\nexport const appTestConfig = defineConfig({});\n',
	"src/client/files.ts": 'import "node:fs/promises"; // reported\n',
	"src/client/notes.ts": 'import { useQuery } from "@tanstack/react-query";\nexport const useNotes = () => useQuery;\n',
	"src/files.spec.ts": 'import { readFileSync } from "node:fs"; // reported\n',
	"src/files.ts": `import { readFile } from "node:fs/promises"; // reported: Imports Node builtin "node:fs/promises" as a value. Use Effect's FileSystem, ChildProcessSpawner, Config and other platform services, or bridge it in an adapters/ module with explicit imports that exposes Effect values; use import type for types. Read environment variables with Config instead of process.env, including in adapters/.
import fs from "fs"; // reported
import "node:os"; // reported
export { cpus } from "node:os"; // reported
const lazy = import("node:os"); // reported
import old = require("node:os"); // reported
import * as child from "node:child_process"; // reported
import * as url from "node:url"; // reported
import * as crypto from "node:crypto"; // reported
import * as module from "node:module"; // reported
import * as util from "node:util"; // reported
import * as buffer from "node:buffer"; // reported
import process from "node:process"; // reported
import type { Stats } from "node:fs";
import { type Dirent } from "node:fs";
`,
	"src/nested/adapters/files.ts": BUILTINS,
	"src/paths.ts": `import { join, posix, win32 } from "node:path";
import { relative } from "node:path/posix";
import { sep } from "path/win32";
export const separators = [join("a", "b"), posix.sep, relative("a", "b"), win32.sep, sep];
`,
	"src/server/chart.ts": 'import { BarChart } from "recharts";\nexport const chart = BarChart;\n',
	"src/settings.ts": `import { parse } from "yaml";
import "shiki";
export { stringify } from "yaml";
const lazy = import("yaml");
import old = require("yaml");
export const settings = parse("a: 1");
`,
	"src/test-support/files.ts": BUILTINS,
};

ruleStory.it(
	"effect/adapter-imports reports every value import of a Node builtin outside adapters/ and test-support/ with its repair, and accepts outside libraries, type imports and node:path",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(adapterImports);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
