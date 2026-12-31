import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

ruleStory.it(
	"files/named-after-export accepts the configuration file that dependency-cruiser finds by its name",
	[repositoryHas({ content: "const configuration = {}; export default configuration;", path: ".dependency-cruiser.ts" })],
	function* ({ check }) {
		expect(yield* check(namedAfterExport)).toStrictEqual([]);
	},
);

ruleStory.it(
	"files/named-after-export accepts a file that the configuration names in entries",
	[repositoryHas({ content: "export const bridge = { version: () => 1 };", path: "src/preload.ts" })],
	function* ({ check }) {
		yield* outcomes([
			["without the entry", () => check(namedAfterExport), [{ file: "src/preload.ts" }]],
			["with the entry", () => check(namedAfterExport, undefined, ".", ["src/preload.ts"]), []],
		]);
	},
);
