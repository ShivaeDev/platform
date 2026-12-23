import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"files/named-after-export accepts a four-digit snake_case migration in the server/migrations folder of an app or a module and reports one that is numbered, spelled or placed differently",
	[
		repositoryHas(
			...[
				"apps/web/src/server/migrations/0020_add_labels.ts",
				"src/modules/admin/users/client/migrations/0008_add_roles.ts",
				"src/modules/admin/users/server/migrations/0008_add_roles.ts",
				"src/server/migrations/0001_create_notes.ts",
				"src/server/migrations/0002-create-labels.ts",
				"src/server/migrations/00003_create_labels.ts",
				"src/server/migrations/0004_Create_labels.ts",
				"src/server/migrations/helpers/0005_add_labels.ts",
				"src/migrations/0006_add_labels.ts",
				"src/server/migrationsExtra/0007_add_labels.ts",
			].map((path) => ({ content: "export default 1;", path })),
		),
	],
	function* ({ check, locations }) {
		yield* check(namedAfterExport);

		yield* assertThat(yield* locations(), (actual) =>
			actual.toEqual([
				"src/migrations/0006_add_labels.ts",
				"src/modules/admin/users/client/migrations/0008_add_roles.ts",
				"src/server/migrations/00003_create_labels.ts",
				"src/server/migrations/0002-create-labels.ts",
				"src/server/migrations/0004_Create_labels.ts",
				"src/server/migrations/helpers/0005_add_labels.ts",
				"src/server/migrationsExtra/0007_add_labels.ts",
			]),
		);
	},
);
