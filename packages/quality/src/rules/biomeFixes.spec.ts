import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

const UNSORTED_DUPLICATES = { content: "export const b = { z: 1, a: 2 }\nexport const twice = { a: 1, a: 2 }\n", path: "src/b.ts" };

const LATER_VISIT = {
	content:
		"export interface Visit {\n\treadonly at: Date;\n}\n\nexport function later(a: Visit, b: Visit): Date {\n\treturn a.at < b.at ? b.at : a.at;\n}\n",
	path: "src/later.ts",
};

const INDEX_OF = {
	content: "export function contains(value: number): boolean {\n\treturn [1, 2, 3].indexOf(value) !== -1;\n}\n",
	path: "src/contains.ts",
};

const THREE_NAMES = {
	content: ["Ada", "Ben", "Cleo"]
		.reduce((text, name) => `${text}\tif (name === "${name}") {\n\t\tgreet("${name}");\n\t}\n`, "export function welcome(name: string): void {\n")
		.concat("}\n"),
	path: "src/welcome.ts",
};

const NESTED_IFS = {
	content:
		"export function admit(a: boolean, next: () => boolean, c: boolean): void {\n\tif (a) {\n\t\tif (next()) {\n\t\t\tif (c) {\n\t\t\t\tgreet();\n\t\t\t}\n\t\t}\n\t}\n}\n",
	path: "src/admit.ts",
};

const CARD = {
	content: "const Card = () => (\n\t<div>\n\t\t<b>card</b>\n\t</div>\n);\n\nexport { Card };\n",
	path: "src/Card.tsx",
};

const TWO_ROUNDS = { content: 'export function isA(text: string): boolean {\n\treturn text.indexOf("a") == 0;\n}\n', path: "src/is-a.ts" };

const UNSORTED_MANIFEST = { content: '{\n\t"version": "1.0.0",\n\t"name": "x"\n}\n', path: "packages/alpha/package.json" };

const SORTED_MANIFEST = '{\n\t"name": "x",\n\t"version": "1.0.0"\n}\n';

const FIXED_IS_A = 'export function isA(text: string): boolean {\n\treturn text.startsWith("a");\n}\n';

repositoryStory.it(
	"quality fix repeats unsafe fixes and formatting until a round rewrites nothing, and names what it leaves to a person because a fix could break it",
	[qualityInstalled(), repositoryHas(UNSORTED_DUPLICATES, LATER_VISIT, INDEX_OF, THREE_NAMES, NESTED_IFS, CARD, TWO_ROUNDS)],
	function* ({ outcome, reads, runs, stdout }) {
		yield* runs("fix");

		yield* outcomes([
			["exit", () => outcome(), "rejected"],
			["what is left", () => stdout(), expect.stringContaining("error biome/lint/complexity/useMathMinMax (1)\n  src/later.ts:6")],
			["fixed twice", () => reads("src/is-a.ts"), FIXED_IS_A],
			["key order and duplicate keys", () => reads("src/b.ts"), "export const b = { z: 1, a: 2 };\nexport const twice = { a: 1, a: 2 };\n"],
			["the later of two Date fields, where Math.max returns a number", () => reads("src/later.ts"), LATER_VISIT.content],
			["indexOf, which includes compares differently from", () => reads("src/contains.ts"), INDEX_OF.content],
			["three ifs in a row, whose middle block Biome writes twice", () => reads("src/welcome.ts"), THREE_NAMES.content],
			["three nested ifs, whose middle condition Biome asks twice", () => reads("src/admit.ts"), NESTED_IFS.content],
			["markup that an arrow function returns", () => reads("src/Card.tsx"), CARD.content],
			[
				"last round",
				() => stdout(),
				expect.stringMatching(/Biome round 2 rewrote 1 file with fixes.*\n.*Biome round 3 rewrote 0 files with fixes and 0 files/u),
			],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality fix with paths rewrites only the files and folders it names",
	[
		qualityInstalled(),
		repositoryHas(UNSORTED_DUPLICATES, TWO_ROUNDS, { ...TWO_ROUNDS, path: "src/names/is-a.ts" }, UNSORTED_MANIFEST, {
			...UNSORTED_MANIFEST,
			path: "packages/beta/package.json",
		}),
	],
	function* ({ outcome, reads, runs }) {
		yield* runs("fix", "src/is-a.ts", "packages/beta");

		yield* outcomes([
			["exit, although src/b.ts has findings", () => outcome(), "passed"],
			["the named file", () => reads("src/is-a.ts"), FIXED_IS_A],
			["the manifest in the named folder", () => reads("packages/beta/package.json"), SORTED_MANIFEST],
			["a file in another folder", () => reads("src/names/is-a.ts"), TWO_ROUNDS.content],
			["a file beside the named one", () => reads("src/b.ts"), UNSORTED_DUPLICATES.content],
			["a manifest outside the named folder", () => reads("packages/alpha/package.json"), UNSORTED_MANIFEST.content],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality lint reports what quality fix leaves to a person",
	[qualityInstalled(), repositoryHas(UNSORTED_DUPLICATES, LATER_VISIT)],
	function* ({ runs, stdout }) {
		yield* runs("lint");

		yield* outcomes([
			["duplicate keys", () => stdout(), expect.stringContaining("error biome/lint/suspicious/noDuplicateObjectKeys (1)\n  src/b.ts:2")],
			["later date", () => stdout(), expect.stringContaining("error biome/lint/complexity/useMathMinMax (1)\n  src/later.ts:6")],
			[
				"unsorted keys",
				() => stdout(),
				expect.stringContaining("error biome/assist/source/useSortedKeys (1)\n  src/b.ts:1  The object properties are not sorted by key."),
			],
		]);
	},
	CLI_TIMEOUT,
);
