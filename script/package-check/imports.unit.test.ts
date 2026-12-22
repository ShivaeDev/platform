import { expect, it } from "vitest";
import { missingImportTargets } from "#package-check/imports.ts";

const imports = { "#kit/*.ts": "./src/kit/*.ts" };
// A quote inside a regular expression and an import inside a template literal must not hide or invent an import.
const MODULE = [
	"const quote = /[\"']/u;",
	'const text = `import "#kit/text.ts";`;',
	'import "effect";',
	'import "#other/alias.ts";',
	'import "#kit/bare.ts";',
	'import { named } from "#kit/named.ts";',
	'export { again } from "#kit/again.ts";',
	'export * from "#kit/star.ts";',
	'await import("#kit/dynamic.ts");',
	"await import(`#kit/template.ts`);",
	'const computed = "#kit/computed.ts";',
	"await import(computed);",
].join("\n");
const DECLARATIONS = [
	'import type { Kit } from "#kit/type.ts";',
	'export type Host = import("#kit/importType.ts").Host;',
	'import host = require("#kit/equals.ts");',
	'declare module "#kit/augmented.ts" {}',
].join("\n");

it("names every way a packed module imports a file that the archive lacks, and nothing that only looks like an import", () => {
	const problems = missingImportTargets(
		imports,
		new Set(["src/kit/named.ts"]),
		new Map([
			["cli.js", MODULE],
			["cli.d.ts", DECLARATIONS],
		]),
	);
	expect(problems).toStrictEqual([
		"cli.js imports #other/alias.ts, which no imports entry declares",
		...["bare", "again", "star", "dynamic", "template"].map(
			(name) => `cli.js imports #kit/${name}.ts, whose target ./src/kit/${name}.ts is not packed`,
		),
		...["type", "importType", "equals", "augmented"].map(
			(name) => `cli.d.ts imports #kit/${name}.ts, whose target ./src/kit/${name}.ts is not packed`,
		),
	]);
});
