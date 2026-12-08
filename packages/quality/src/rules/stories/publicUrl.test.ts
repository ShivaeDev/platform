import { publicUrl } from "#rules/stories/publicUrl.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

for (const [imports, read] of [
	['import { Config } from "effect";', 'Config.URL("PUBLIC_URL").pipe(Config.option);'],
	['import * as Config from "effect/Config";', 'Config.string("PUBLIC_URL");'],
	['import { Config, Schema } from "effect";', 'Config.schema(Schema.String, "PUBLIC_URL");'],
	['import process from "node:process";', 'new URL(process.env.PUBLIC_URL ?? "http://127.0.0.1:5173");'],
	['import { env } from "node:process";', 'env["PUBLIC_URL"];'],
	["", "const { PUBLIC_URL: origin } = process.env;"],
] as const) {
	ruleStory.it(
		`boundaries/public-url reports ${read} in every file`,
		[repositoryHas({ content: `${imports}\n${read}`, path: "src/links.ts" }, { content: `${imports}\n${read}`, path: "src/publicOrigin.ts" })],
		function* ({ check, locations }) {
			yield* check(publicUrl);

			yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/links.ts:2", "src/publicOrigin.ts:2"]));
		},
	);
}

ruleStory.it(
	"boundaries/public-url points a PUBLIC_URL read to the shared public origin",
	[repositoryHas({ content: 'import { Config } from "effect";\nConfig.URL("PUBLIC_URL");', path: "src/host.ts" })],
	function* ({ check, messages }) {
		yield* check(publicUrl);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual([
				"Reads PUBLIC_URL. Yield publicOrigin from @shivaedev/environment/publicOrigin.ts instead: it requires PUBLIC_URL in a deployment and defaults it only in a development or test process.",
			]),
		);
	},
);

for (const content of [
	'spawn("node", ["server.ts"], { env: { "PUBLIC_URL": "https://app.example" } });',
	'process.env.PUBLIC_URL = "https://app.example";',
	'import { Config } from "effect";\nConfig.URL("PUBLIC_URL_PREFIX");',
]) {
	ruleStory.it(`boundaries/public-url accepts ${content}`, [repositoryHas({ content, path: "src/runner.ts" })], function* ({ check, findings }) {
		yield* check(publicUrl);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	});
}
