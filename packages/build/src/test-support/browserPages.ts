export function pageLoading(script: string): string {
	return `<!doctype html>
<html>
	<body>
		<script type="module" src="${script}"></script>
	</body>
</html>
`;
}

function entry(name: string) {
	return `export const entry = "the ${name} entry";\n`;
}

export const DEPENDENCY_ENTRIES = ["the browser entry", "the module entry", "the default entry"];

// Everything a page may import: its generated client, Platform's own client code, a contract that lists only streams, a workspace
// package and a dependency with separate browser and module entries.
export const BROWSER_PAGE: Readonly<Record<string, string>> = {
	"index.html": pageLoading("/src/client.ts"),
	"node_modules/entry-fixture/browser.js": entry("browser"),
	"node_modules/entry-fixture/default.js": entry("default"),
	"node_modules/entry-fixture/lazy.js": entry("lazy"),
	"node_modules/entry-fixture/module.js": entry("module"),
	// Written as text, because a package's export conditions match in the order they are written and default comes last.
	"node_modules/entry-fixture/package.json": `{
	"name": "entry-fixture",
	"type": "module",
	"exports": {
		".": { "browser": "./browser.js", "default": "./default.js" },
		"./lazy": "./lazy.js",
		"./module": { "module": "./module.js", "default": "./default.js" }
	}
}
`,
	"packages/billing/package.json": `{ "name": "@fixture/billing", "type": "module", "exports": { "./*.ts": "./src/*.ts" } }
`,
	"packages/billing/src/total.ts": `export function total(amounts: readonly number[]): number {
	return amounts.reduce((sum, amount) => sum + amount, 0);
}
`,
	"src/client.ts": `import { entry as browserOrDefault } from "entry-fixture";
import { entry as moduleOrDefault } from "entry-fixture/module";
import { total } from "@fixture/billing/total.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Notes } from "#generated/modules/notes/notes.ts";
import { Ticks } from "#modules/ticks/contract.ts";

console.log(browserOrDefault, moduleOrDefault, total([1, 2]), sessionApp, Notes, Ticks);
import("entry-fixture/lazy").then(({ entry: lazy }) => console.log(lazy));
`,
	"src/modules/ticks/contract.ts": `import { Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
import { stream } from "@shivaedev/contract/operation.ts";

export const Ticks = contract("ticks", { streams: [stream("watch", { reads: () => [], success: Schema.String })] });
`,
};

const SCREENS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function part(name: string) {
	return `export function ${name}() { console.log("the ${name}"); }\n`;
}

function screen(number: number) {
	const parts = [...(number < 9 ? ["clock"] : []), ...(number > 1 ? ["chart"] : []), "heading"];
	return `${parts.map((name) => `import { ${name} } from "./${name}.ts";\n`).join("")}${parts.map((name) => `${name}();\n`).join("")}`;
}

export const PAGE_WITH_SCREENS: Readonly<Record<string, string>> = {
	"index.html": pageLoading("/src/client.ts"),
	"src/chart.ts": part("chart"),
	"src/client.ts": `import { heading } from "./heading.ts";
heading();
${SCREENS.map((number) => `import("./screen${number}.ts");\n`).join("")}`,
	"src/clock.ts": part("clock"),
	"src/heading.ts": part("heading"),
	...Object.fromEntries(SCREENS.map((number) => [`src/screen${number}.ts`, screen(number)])),
};
