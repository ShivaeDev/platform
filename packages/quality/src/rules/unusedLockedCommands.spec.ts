import { expect } from "@effect/vitest";
import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

ruleStory.it(
	"code/unused takes the package whose command a script runs behind heavy-lock as used and keeps one that no script runs reported",
	[
		repositoryHas(
			{
				content:
					'{"name":"app","type":"module","scripts":{"start":"node src/main.ts","test":"heavy-lock -- rerun-tests --coverage"},"devDependencies":{"@fixture/heavy-lock":"*","@fixture/rerun":"*","@fixture/unused":"*"}}',
				path: "package.json",
			},
			{ content: "console.log(1);", path: "src/main.ts" },
			{ content: '{"name":"@fixture/heavy-lock","bin":{"heavy-lock":"./cli.js"}}', path: "node_modules/@fixture/heavy-lock/package.json" },
			{ content: '{"name":"@fixture/rerun","bin":{"rerun-tests":"./cli.js"}}', path: "node_modules/@fixture/rerun/package.json" },
			{ content: '{"name":"@fixture/unused","bin":{"unused":"./cli.js"}}', path: "node_modules/@fixture/unused/package.json" },
		),
	],
	function* ({ check }) {
		expect(yield* check(unusedCode)).toStrictEqual([expect.objectContaining({ file: "package.json", subject: "devDependencies:@fixture/unused" })]);
	},
);
