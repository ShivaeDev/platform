import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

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

const CARD = {
	content: "const Card = () => (\n\t<div>\n\t\t<b>card</b>\n\t</div>\n);\n\nexport { Card };\n",
	path: "src/Card.tsx",
};

const TWO_ROUNDS = { content: 'export function isA(text: string): boolean {\n\treturn text.indexOf("a") == 0;\n}\n', path: "src/is-a.ts" };

repositoryStory.it(
	"quality fix formats a file but keeps its key order and duplicate keys for a person to decide on",
	[qualityInstalled(), repositoryHas(UNSORTED_DUPLICATES)],
	function* ({ reads, runs }) {
		yield* runs("fix");

		yield* assertThat(yield* reads("src/b.ts"), (actual) => actual.toBe("export const b = { z: 1, a: 2 };\nexport const twice = { a: 1, a: 2 };\n"));
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality lint reports unsorted keys under biome/assist/source/useSortedKeys and duplicate keys under biome/lint/suspicious/noDuplicateObjectKeys",
	[qualityInstalled(), repositoryHas(UNSORTED_DUPLICATES)],
	function* ({ runs, stdout }) {
		yield* runs("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["duplicate keys", () => stdout(), expect.stringContaining("error biome/lint/suspicious/noDuplicateObjectKeys (1)\n  src/b.ts:2")],
				[
					"unsorted keys",
					() => stdout(),
					expect.stringContaining("error biome/assist/source/useSortedKeys (1)\n  src/b.ts:1  The object properties are not sorted by key."),
				],
			]),
		);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality fix applies unsafe fixes and repeats Biome rounds until one rewrites nothing, since one fix can make room for another",
	[qualityInstalled(), repositoryHas(TWO_ROUNDS)],
	function* ({ reads, runs, stdout }) {
		yield* runs("fix");

		yield* withMatchers((expect) =>
			outcomes([
				["fixed source", () => reads("src/is-a.ts"), 'export function isA(text: string): boolean {\n\treturn text.startsWith("a");\n}\n'],
				[
					"report",
					() => stdout(),
					expect.stringContaining(
						[
							"quality: Biome round 1 rewrote 1 file with fixes and 0 files with the format pass.",
							"quality: Biome round 2 rewrote 1 file with fixes and 0 files with the format pass.",
							"quality: Biome round 3 rewrote 0 files with fixes and 0 files with the format pass.",
						].join("\n"),
					),
				],
			]),
		);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality fix leaves a ternary that picks the later of two Date fields and an indexOf comparison as written, since Math.max returns a number and includes compares differently",
	[qualityInstalled(), repositoryHas(LATER_VISIT, INDEX_OF)],
	function* ({ reads, runs }) {
		yield* runs("fix");

		yield* outcomes([
			["later date", () => reads("src/later.ts"), LATER_VISIT.content],
			["indexOf", () => reads("src/contains.ts"), INDEX_OF.content],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality fix keeps the markup that a component written as an arrow function returns",
	[qualityInstalled(), repositoryHas(CARD)],
	function* ({ reads, runs }) {
		yield* runs("fix");

		yield* assertThat(yield* reads("src/Card.tsx"), (actual) => actual.toBe(CARD.content));
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality lint reports a ternary that picks the later of two values under biome/lint/complexity/useMathMinMax",
	[qualityInstalled(), repositoryHas(LATER_VISIT)],
	function* ({ runs, stdout }) {
		yield* runs("lint");

		yield* assertThat(yield* stdout(), (actual) => actual.toContain("error biome/lint/complexity/useMathMinMax (1)\n  src/later.ts:6"));
	},
	CLI_TIMEOUT,
);
