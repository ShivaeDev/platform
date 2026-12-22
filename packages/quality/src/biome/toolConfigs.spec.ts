import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { assertThat } from "#testing/assertThat.ts";

biomeStory.it(
	"Biome accepts the default export that a tool requires in dependency-cruiser configs and numbered server migrations, and rejects it everywhere else",
	[
		presetInstalled(),
		repositoryHas(
			...[
				".dependency-cruiser.ts",
				"apps/desktop/.dependency-cruiser.ts",
				"apps/web/src/server/migrations/0020_add_labels.ts",
				"src/dependency-cruiser.ts",
				"src/migrations/0006_add_labels.ts",
				"src/modules/labels/server/migrations/0002_create_labels.ts",
				"src/server/migrations/0001_create_notes.ts",
				"src/server/migrations/0002-create-labels.ts",
				"src/server/migrations/00003_create_labels.ts",
				"src/server/migrations/applySchema.ts",
				"src/server/migrations/helpers/0005_add_labels.ts",
			].map((path) => ({ content: "export default {};\n", path })),
		),
	],
	function* ({ checks, reported }) {
		yield* checks();

		yield* assertThat(yield* reported("lint/style/noDefaultExport"), (actual) =>
			actual.toEqual([
				"src/dependency-cruiser.ts:1",
				"src/migrations/0006_add_labels.ts:1",
				"src/server/migrations/00003_create_labels.ts:1",
				"src/server/migrations/0002-create-labels.ts:1",
				"src/server/migrations/applySchema.ts:1",
				"src/server/migrations/helpers/0005_add_labels.ts:1",
			]),
		);
	},
);
