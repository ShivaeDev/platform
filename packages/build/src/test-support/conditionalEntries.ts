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

export const conditionalEntries = {
	dependency: { ...DEPENDENCY, ...PAGE },
	names: ["the browser entry", "the module entry", "the default entry"],
} as const;
