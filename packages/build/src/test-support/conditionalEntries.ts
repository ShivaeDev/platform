// Each entry names itself, so the bundle or the test's title shows which one the export conditions picked.
function entry(name: string) {
	return `export const entry = "the ${name} entry";\n`;
}

const DEPENDENCY = {
	"node_modules/entry-fixture/browser.js": entry("browser"),
	"node_modules/entry-fixture/default.js": entry("default"),
	"node_modules/entry-fixture/module.js": entry("module"),
	// Written as text, because a package's export conditions match in the order they are written and default comes last.
	"node_modules/entry-fixture/package.json": `{
	"name": "entry-fixture",
	"type": "module",
	"exports": {
		".": { "browser": "./browser.js", "default": "./default.js" },
		"./module": { "module": "./module.js", "default": "./default.js" }
	}
}
`,
};

const PAGE = {
	"src/client.ts": `import { entry as browserOrDefault } from "entry-fixture";
import { entry as moduleOrDefault } from "entry-fixture/module";

console.log(browserOrDefault, moduleOrDefault);
`,
};

// Vitest hands a package in node_modules to Node, which resolves it with Node's own conditions, so the test reaches its entries
// through the application's own subpath import, which the test server resolves.
const TEST = {
	"package.json": `{
	"name": "fixture-app",
	"private": true,
	"type": "module",
	"imports": {
		"#entry": { "module": "./src/entry/module.ts", "default": "./src/entry/default.ts" },
		"#*": "./src/*"
	}
}
`,
	"src/entry.test.ts": `import { test } from "vitest";
import { entry } from "#entry";

test(\`the test imported \${entry}\`, () => {});
`,
	"src/entry/default.ts": entry("default"),
	"src/entry/module.ts": entry("module"),
	"vitest.config.mjs": `import { appTestConfig } from "@shivaedev/build/adapters/appTestConfig.ts";

export default appTestConfig(["@shivaedev/source"]);
`,
};

export const ENTRY_NAMES = ["the browser entry", "the module entry", "the default entry"] as const;

export const CONDITIONAL_ENTRIES = { dependency: { ...DEPENDENCY, ...PAGE }, test: TEST };
