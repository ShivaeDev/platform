import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { effectNames } from "#rules/imports/effectNames.ts";
import { repositoryStory, repositoryHas as treeHas } from "#test/repositoryStory.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

ruleStory.it(
	"a renamed Effect module is reported only where the module is named like a global",
	[
		repositoryHas(
			{ content: 'import { Array as Arr, Record as Rec } from "effect";\nexport const first = [Arr.head, Rec.map];\n', path: "src/renamed.ts" },
			{ content: 'import { Array, Effect as Program, Record } from "effect";\nexport const all = [Array, Program, Record];\n', path: "src/own.ts" },
			{ content: 'import { Array as Arr } from "#list.ts";\nexport const list = Arr;\n', path: "src/foreign.ts" },
		),
	],
	function* ({ check, locations }) {
		yield* check(effectNames);

		expect(yield* locations()).toStrictEqual(["src/renamed.ts:1", "src/renamed.ts:1"]);
	},
);

const RENAMED = `import { Array as Arr, Number as Num, Record as Rec, String as Str, Symbol as Sym } from "effect";

export type Names = Array<string> | Arr.NonEmptyArray<string>;
export const parts = { Arr, Num: 1, size: Rec.size({ Str: 1 }) };
export const texts = Array.from([1], String);
export const full = texts.filter(Str.isNonEmpty);
export const held = texts.map(Number).map(Num.increment);
export const isList = Array.isArray(held);
export const key = Sym.isSymbol(Symbol.for("key"));
`;

const RESTORED = `import { Array, Number, Record, String, Symbol } from "effect";

export type Names = Array<string> | Array.NonEmptyArray<string>;
export const parts = { Arr: Array, Num: 1, size: Record.size({ Str: 1 }) };
export const texts = Array.Array.from([1], String.String);
export const full = texts.filter(String.isNonEmpty);
export const held = texts.map(Number.Number).map(Number.increment);
export const isList = Array.isArray(held);
export const key = Symbol.isSymbol(globalThis.Symbol.for("key"));
`;

repositoryStory.it(
	"quality fix gives Effect's modules their own names back and keeps what the file did with the globals",
	[treeHas({ content: RENAMED, path: "src/summary.ts" }, { content: RENAMED, path: "src/untouched.ts" })],
	function* ({ reads, runs }) {
		yield* runs("fix", "src/summary.ts");

		yield* outcomes([
			["the named file", () => reads("src/summary.ts"), RESTORED],
			["a file it does not name", () => reads("src/untouched.ts"), RENAMED],
		]);
	},
	CLI_TIMEOUT,
);
