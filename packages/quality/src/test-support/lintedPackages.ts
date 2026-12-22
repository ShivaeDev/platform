import { compositionFiles } from "#test/compositionFiles.ts";
import { serviceModule } from "#test/effectPolicyFiles.ts";
import type { SeedFile } from "#testing/adapters/tree.ts";

// What a fast check and a deep check report in the file, from its line number on.
interface LintedFile extends SeedFile {
	readonly deep?: string;
	readonly fast?: string;
}

const LOCAL_RULES = `import { defineRule } from "@shivaedev/quality/rule.ts";

function finds(word, message) {
	return ({ sources }) => sources.filter((file) => file.text.includes(word)).map((file) => ({ file: file.path, line: 1, message }));
}

export default {
	local: [
		defineRule({ check: finds("someday", "Name the day."), depth: "deep", description: "Name each day.", id: "local/days" }),
		defineRule({
			check: finds("draft", "Replace the draft."),
			deepHalf: { check: finds("review", "Finish the review."), name: "reviews" },
			description: "Replace drafts and finish reviews.",
			id: "local/notes",
		}),
	],
	sources: ["packages"],
};
`;

const FILES: readonly LintedFile[] = [
	{ content: "node_modules/\n", path: ".gitignore" },
	{ content: '{ "extends": ["@shivaedev/quality/biome/preset.json"] }', path: "biome.json" },
	{ content: '{"workspaces":["packages/*"]}', path: "package.json" },
	{ content: LOCAL_RULES, path: "quality.config.ts" },
	...["alpha", "beta"].flatMap((name) => [
		{ content: `{"name":"@demo/${name}","type":"module","dependencies":{"effect":"*"}}`, path: `packages/${name}/package.json` },
		{
			...serviceModule(`packages/${name}/src/store.ts`, "export function reads(store: Store) { return store.read(); }"),
			deep: "2  Parameter store carries a service.",
		},
		{
			...compositionFiles(`packages/${name}/src/application.ts`, false),
			fast: "6  Do not re-provide a captured Effect context in core code.",
		},
	]),
	{
		content: 'export function fail(): never {\n\tthrow new Error("failed");\n}\n',
		fast: "2  Uses throw statement.",
		path: "packages/alpha/src/fail.ts",
	},
	{
		content: 'import { fail } from "./fail.ts";\n\nexport const stop = () => fail();\n',
		deep: "3  Uses throwing helper call (fail).",
		path: "packages/alpha/src/stop.ts",
	},
	{
		content: 'function refuse(): never {\n\tthrow new Error("refused");\n}\n\nexport const guard = () => refuse();\n',
		fast: "5  Uses throwing helper call (refuse).",
		path: "packages/alpha/src/guard.ts",
	},
	{
		content: "export const settle = (work: Promise<number>) => work;\n",
		deep: "1  Uses Promise-typed parameter (work).",
		path: "packages/alpha/src/settle.ts",
	},
	{
		content: 'export const note = "draft for review";\n',
		deep: "1  Finish the review.",
		fast: "1  Replace the draft.",
		path: "packages/alpha/src/note.ts",
	},
	{ content: 'export const due = "someday";\n', deep: "1  Name the day.", path: "packages/alpha/src/due.ts" },
];

export const lintedPackages: readonly SeedFile[] = FILES;
export const FAST_FINDINGS = FILES.flatMap(({ fast, path }) => (fast === undefined ? [] : [`${path}:${fast}`]));
export const DEEP_FINDINGS = FILES.flatMap(({ deep, path }) => (deep === undefined ? [] : [`${path}:${deep}`]));
