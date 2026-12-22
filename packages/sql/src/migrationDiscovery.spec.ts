import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { discoveredMigrations, folderApplied, folderMissing } from "#test/discoveredMigrations.ts";

discoveredMigrations.it(
	"a new file in the migrations folder is the only one the next deploy runs",
	[folderApplied("0001_create_labels.ts", "create table folder_labels (label text primary key)")],
	function* ({ addMigration, labels, migrate, runs }) {
		yield* addMigration("0002_seed_labels.ts", "insert into folder_labels (label) values ('Discovered')");

		yield* migrate();

		yield* outcomes([
			["labels", () => labels(), ["Discovered"]],
			["runs", () => runs(), [[[2, "seed_labels"]]]],
		]);
	},
);

discoveredMigrations.it("a missing migrations folder fails the deploy and is named", [folderMissing], function* ({ migrate, runs }) {
	yield* migrate();

	expect(yield* runs()).toStrictEqual([
		'failed with a failed migration: Cannot read the migrations folder <directory>/migrations: pass the folder that contains "migrations"',
	]);
});

discoveredMigrations.it(
	"a .sql file runs only through its .ts migration, as a whole or not at all",
	[],
	function* ({ addScript, addScriptReader, labels, migrate, runs }) {
		// The label holds a semicolon and the dollar quote that sqlScript would put around the text.
		yield* addScript(
			"0001_create_labels.sql",
			"create table folder_labels (label text primary key);\ninsert into folder_labels (label) values ('Printer''s; $sql_script_text$');\nselect count(*) from folder_labels;",
		);
		yield* addScriptReader("0001_create_labels.ts");
		yield* addScript("0002_stray_labels.sql", "insert into folder_labels (label) values ('Stray');");
		yield* migrate();

		yield* addScript(
			"0003_failing_labels.sql",
			"insert into folder_labels (label) values ('Lost');\ninsert into folder_labels (missing) values ('Never');",
		);
		yield* addScriptReader("0003_failing_labels.ts");
		yield* migrate();

		yield* outcomes([
			["labels", () => labels(), ["Printer's; $sql_script_text$"]],
			["runs", () => runs(), [[[1, "create_labels"]], 'failed with a failed migration: Migration "3_failing_labels" failed']],
		]);
	},
);

discoveredMigrations.it(
	"two files with one number fail the deploy, which names both and applies nothing",
	[],
	function* ({ addMigration, labelTableExists, migrate, runs }) {
		yield* addMigration("0001_create_labels.ts", "create table folder_labels (label text primary key)");
		yield* addMigration("0001_seed_labels.ts", "insert into folder_labels (label) values ('Seeded')");

		yield* migrate();

		yield* outcomes([
			["label table exists", () => labelTableExists(), false],
			[
				"runs",
				() => runs(),
				[
					"failed with duplicate migrations: Migrations in <directory>/migrations share an id: 0001_create_labels.ts and 0001_seed_labels.ts. Give each migration its own number",
				],
			],
		]);
	},
);
