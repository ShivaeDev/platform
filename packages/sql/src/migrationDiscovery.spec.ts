import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { discoveredMigrations, folderApplied, folderMissing } from "#test/discoveredMigrations.ts";

discoveredMigrations.it(
	"adding a higher-numbered file to the migrations folder applies only that migration on the next run",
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

discoveredMigrations.it(
	"a directory without a migrations folder fails the run with a message naming the folder it looked for instead of applying nothing",
	[folderMissing],
	function* ({ migrate, runs }) {
		yield* migrate();

		expect(yield* runs()).toStrictEqual([
			'failed with a failed migration: Cannot read the migrations folder <directory>/migrations: pass the folder that contains "migrations"',
		]);
	},
);

discoveredMigrations.it(
	"a folder mixing .ts and .sql migrations applies them in id order, running every statement of each .sql file",
	[],
	function* ({ addMigration, addScript, labels, migrate, runs }) {
		yield* addScript(
			"0001_create_labels.sql",
			"create table folder_labels (label text primary key);\ninsert into folder_labels (label) values ('From SQL');",
		);
		yield* addMigration("0002_seed_labels.ts", "insert into folder_labels (label) values ('From TypeScript')");
		yield* addScript(
			"0003_more_labels.sql",
			"insert into folder_labels (label) values ('Again');\ninsert into folder_labels (label) values ('Once more');",
		);

		yield* migrate();

		yield* outcomes([
			["labels", () => labels(), ["Again", "From SQL", "From TypeScript", "Once more"]],
			[
				"runs",
				() => runs(),
				[
					[
						[1, "create_labels"],
						[2, "seed_labels"],
						[3, "more_labels"],
					],
				],
			],
		]);
	},
);

discoveredMigrations.it(
	"a .ts and a .sql migration sharing an id fail the run as duplicates naming both files and how to separate them, and nothing is applied",
	[],
	function* ({ addMigration, addScript, labelTableExists, migrate, runs }) {
		yield* addMigration("0001_create_labels.ts", "create table folder_labels (label text primary key)");
		yield* addScript("0001_create_labels.sql", "create table folder_labels (label text primary key);");

		yield* migrate();

		yield* outcomes([
			["label table exists", () => labelTableExists(), false],
			[
				"runs",
				() => runs(),
				[
					"failed with duplicate migrations: Migrations in <directory>/migrations share an id: 0001_create_labels.sql and 0001_create_labels.ts. A .sql file here runs as its own migration; move a .sql that a .ts migration reads out of this folder, or delete the .ts",
				],
			],
		]);
	},
);

discoveredMigrations.it(
	"two .ts migrations sharing an id fail the run as duplicates naming both files and asking for a new number, and nothing is applied",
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

discoveredMigrations.it(
	"a .sql migration whose second statement fails leaves its first statement unapplied",
	[],
	function* ({ addScript, labelTableExists, migrate, runs }) {
		yield* addScript(
			"0001_create_labels.sql",
			"create table folder_labels (label text primary key);\ninsert into folder_labels (missing) values ('lost');",
		);

		yield* migrate();

		yield* outcomes([
			["label table exists", () => labelTableExists(), false],
			["runs", () => runs(), ['failed with a failed migration: Migration "1_create_labels" failed']],
		]);
	},
);
