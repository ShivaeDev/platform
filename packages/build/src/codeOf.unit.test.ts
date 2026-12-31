import { expect, it } from "vitest";
import { codeOf, type Scripts } from "#codeOf.ts";

const scripts: Scripts = new Map([
	["assets/index.js", { entry: true, imports: ["assets/libraries.js"], names: ["app"] }],
	["assets/libraries.js", { entry: false, imports: [], names: [] }],
	["assets/NotePage.js", { entry: false, imports: ["assets/index.js", "assets/shared.js"], names: ["NotePage"] }],
	["assets/shared.js", { entry: false, imports: ["assets/libraries.js", "assets/icons.js"], names: ["form", "SharedPage"] }],
	["assets/icons.js", { entry: false, imports: [], names: [] }],
]);

it.each([
	["a page's own file and what only pages share", "NotePage", ["/assets/NotePage.js", "/assets/shared.js", "/assets/icons.js"]],
	["a page that landed in a shared file", "SharedPage", ["/assets/shared.js", "/assets/icons.js"]],
	["a page that the app starts with", "app", []],
	["a page of a package, which has no name in the app", "AdminErrorsPage", []],
])("%s", (_, name, files) => {
	expect(codeOf(scripts, name)).toStrictEqual(files);
});
