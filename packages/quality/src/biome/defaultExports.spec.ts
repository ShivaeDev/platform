import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";

const REQUIRED = [
	".dependency-cruiser.ts",
	"apps/desktop/.dependency-cruiser.ts",
	"apps/web/src/server/migrations/0020_add_labels.ts",
	"apps/web/test/report.ts",
	"apps/web/test/setup.ts",
	"apps/admin/test/report.ts",
	"apps/admin/test/setup.ts",
	"src/modules/labels/server/migrations/0002_create_labels.ts",
	"src/server/migrations/0001_create_notes.ts",
];

const CHOSEN = [
	"apps/web/src/ordinary.ts",
	"src/dependency-cruiser.ts",
	"src/migrations/0006_add_labels.ts",
	"src/server/migrations/0002-create-labels.ts",
	"src/server/migrations/00003_create_labels.ts",
	"src/server/migrations/applySchema.ts",
	"src/server/migrations/helpers/0005_add_labels.ts",
];

biomeStory.it(
	"a default export is accepted where a tool requires it, in its config, a numbered migration or a file a Vitest script names, and refused elsewhere",
	[
		presetInstalled(),
		repositoryHas(
			...[...REQUIRED, ...CHOSEN].map((path) => ({ content: "export default {};\n", path })),
			{
				content: JSON.stringify({ name: "web", scripts: { test: "vitest run --config test/setup.ts --reporter test/report.ts" } }),
				path: "apps/web/package.json",
			},
			{
				content: JSON.stringify({ name: "admin", scripts: { test: 'vitest run --config="test/setup.ts" --reporter=./test/report.ts' } }),
				path: "apps/admin/package.json",
			},
		),
	],
	function* ({ checks, linesOf }) {
		yield* checks();

		yield* outcomes([
			...REQUIRED.map((path) => [path, () => linesOf("lint/style/noDefaultExport", path), []] as const),
			...CHOSEN.map((path) => [path, () => linesOf("lint/style/noDefaultExport", path), [1]] as const),
		]);
	},
);
