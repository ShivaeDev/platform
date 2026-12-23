import { biome } from "#rules/biome.ts";
import { qualityInstalled, repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"noProcessGlobal names an adapters/ module with explicit imports and Config as its repairs, and accepts that module",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: '{"extends":["@shivaedev/quality/biome/preset.json"]}', path: "biome.json" },
			{ content: "node_modules/\n", path: ".gitignore" },
			{ content: "export const cwd = process.cwd();", path: "src/cwd.ts" },
			{
				content: 'import process from "node:process";\nimport { Effect } from "effect";\n\nexport const cwd = Effect.sync(() => process.cwd());\n',
				path: "src/adapters/cwd.ts",
			},
		),
	],
	function* ({ check }) {
		const findings = yield* check(biome);
		const named = findings.filter(({ subject }) => subject === undefined || subject === "lint/correctness/noProcessGlobal" || subject === "plugin");

		yield* assertThat(
			named.map(({ file, subject }) => [file, subject]),
			(actual) =>
				actual.toEqual([
					["src/cwd.ts", "plugin"],
					["src/cwd.ts", "lint/correctness/noProcessGlobal"],
				]),
		);
		yield* assertThat(named[1]?.message, (actual) =>
			actual.toMatch(/an adapters\/ module with explicit imports that exposes Effect values.*Config/su),
		);
	},
);
