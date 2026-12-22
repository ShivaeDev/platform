import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { assertThat } from "#testing/assertThat.ts";

for (const flags of ["--config test/setup.ts --reporter test/report.ts", '--config="test/setup.ts" --reporter=./test/report.ts']) {
	biomeStory.it(
		"Biome accepts explicit Vitest config and reporter contracts beside ordinary module defaults",
		[
			presetInstalled(),
			repositoryHas(
				{ content: JSON.stringify({ name: "app", scripts: { test: `vitest run ${flags}` } }), path: "apps/web/package.json" },
				{ content: "export default {};\n", path: "apps/web/test/setup.ts" },
				{ content: "export default class Reporter {}\n", path: "apps/web/test/report.ts" },
				{ content: "export default {};\n", path: "apps/web/src/ordinary.ts" },
			),
		],
		function* ({ checks, reported }) {
			yield* checks();
			yield* assertThat(yield* reported("lint/style/noDefaultExport"), (actual) => actual.toEqual(["apps/web/src/ordinary.ts:1"]));
		},
	);
}
