import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

for (const directory of ["", "packages/app/"]) {
	ruleStory.it(
		`files/named-after-export accepts numbered migrations only in module server migration folders under ${directory || "the root"}`,
		[
			repositoryHas(
				...["users", "admin/users", "admin/area/users"].flatMap((module) =>
					["server/migrations", "client/migrations", "server/migrations/nested"].map((folder) => ({
						content: "export default 1;",
						path: `${directory}src/modules/${module}/${folder}/0001_accounts.ts`,
					})),
				),
			),
		],
		function* ({ check, locations }) {
			yield* check(namedAfterExport);

			yield* assertThat(yield* locations(), (actual) =>
				actual.toEqual([
					`${directory}src/modules/admin/area/users/client/migrations/0001_accounts.ts`,
					`${directory}src/modules/admin/area/users/server/migrations/0001_accounts.ts`,
					`${directory}src/modules/admin/area/users/server/migrations/nested/0001_accounts.ts`,
					`${directory}src/modules/admin/users/client/migrations/0001_accounts.ts`,
					`${directory}src/modules/admin/users/server/migrations/nested/0001_accounts.ts`,
					`${directory}src/modules/users/client/migrations/0001_accounts.ts`,
					`${directory}src/modules/users/server/migrations/nested/0001_accounts.ts`,
				]),
			);
		},
	);
}

ruleStory.it(
	"files/named-after-export accepts a four-digit snake_case migration in any src/server/migrations folder and reports one that is numbered, spelled or placed differently",
	[
		repositoryHas(
			...[
				"apps/web/src/server/migrations/0020_add_labels.ts",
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
				"src/server/migrations/00003_create_labels.ts",
				"src/server/migrations/0002-create-labels.ts",
				"src/server/migrations/0004_Create_labels.ts",
				"src/server/migrations/helpers/0005_add_labels.ts",
				"src/server/migrationsExtra/0007_add_labels.ts",
			]),
		);
	},
);
