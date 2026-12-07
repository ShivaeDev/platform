import { nodeEnv } from "#rules/stories/nodeEnv.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const OWNER = { glob: "src/deployment.ts", reason: "This module decides whether the process is a deployment." };

for (const [imports, read] of [
	['import { Config } from "effect";', 'Config.String("NODE_ENV").pipe(Config.withDefault("development"));'],
	['import * as Config from "effect/Config";', 'Config.string("NODE_ENV");'],
	['import { Config, Schema } from "effect";', 'Config.schema(Schema.String, "NODE_ENV");'],
	['import process from "node:process";', 'process.env.NODE_ENV === "production";'],
	['import { env } from "node:process";', 'env["NODE_ENV"];'],
	["", "const { NODE_ENV: mode } = process.env;"],
] as const) {
	ruleStory.it(
		`boundaries/node-env reports ${read} outside the configured owner`,
		[repositoryHas({ content: `${imports}\n${read}`, path: "src/mailer.ts" }, { content: `${imports}\n${read}`, path: "src/deployment.ts" })],
		function* ({ check, locations }) {
			yield* check(nodeEnv, { owners: [OWNER] });

			yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/mailer.ts:2"]));
		},
	);
}

ruleStory.it(
	"boundaries/node-env points a NODE_ENV read to the shared deployment check",
	[repositoryHas({ content: 'import { Config } from "effect";\nConfig.String("NODE_ENV");', path: "src/tracing.ts" })],
	function* ({ check, messages }) {
		yield* check(nodeEnv);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual([
				"Reads NODE_ENV outside its owner. Yield isDevelopment from @shivaedev/environment/deployment.ts instead: it counts only NODE_ENV=development or test as development, so a deployment that leaves NODE_ENV unset or names it staging is treated as a deployment.",
			]),
		);
	},
);

for (const content of [
	'spawn("node", ["app.ts"], { env: { "NODE_ENV": "development" } });',
	'process.env.NODE_ENV = "test";',
	'import { Config } from "effect";\nConfig.String("NODE_ENVIRONMENT");',
]) {
	ruleStory.it(`boundaries/node-env accepts ${content}`, [repositoryHas({ content, path: "src/runner.ts" })], function* ({ check, findings }) {
		yield* check(nodeEnv);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	});
}
