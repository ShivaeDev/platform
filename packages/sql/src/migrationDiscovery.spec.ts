import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deploys } from "#test/deploys.ts";
import { migrationThatRuns, RUNS_ITS_SQL_FILE } from "#test/migrationFiles.ts";

const CREATE = { "0001_create_labels.ts": migrationThatRuns("create table labels (label text primary key)") };

deploys.it("a new file in the migrations folder is the only one the next deploy runs", [], function* ({ deployFiles, sql }) {
	yield* deployFiles(CREATE);

	yield* outcomes([
		["the next deploy", () => deployFiles({ ...CREATE, "0002_seed.ts": migrationThatRuns("insert into labels values ('New')") }), [[2, "seed"]]],
		["labels", () => sql`select label from labels`, [{ label: "New" }]],
	]);
});

deploys.it("a missing migrations folder fails the deploy and is named", [], function* ({ deployFiles }) {
	yield* outcomes([
		[
			"the deploy",
			() => deployFiles(undefined),
			expect.stringContaining('Cannot read the migrations folder <directory>/migrations: pass the folder that contains "migrations"'),
		],
	]);
});

deploys.it("a .sql file runs only through its .ts migration, as a whole or not at all", [], function* ({ deployFiles, sql }) {
	// The label holds a semicolon and the dollar quote that sqlScript would put around the text.
	const files = {
		"0001_create_labels.sql":
			"create table labels (label text primary key);\ninsert into labels values ('Printer''s; $sql_script_text$');\nselect count(*) from labels;",
		"0001_create_labels.ts": RUNS_ITS_SQL_FILE,
		"0002_stray.sql": "insert into labels values ('Stray');",
	};
	const failing = {
		"0003_failing.sql": "insert into labels values ('Lost');\ninsert into labels (missing) values ('Never');",
		"0003_failing.ts": RUNS_ITS_SQL_FILE,
	};

	yield* outcomes([
		["a deploy", () => deployFiles(files), [[1, "create_labels"]]],
		[
			"one whose second statement fails",
			() => deployFiles({ ...files, ...failing }),
			expect.stringContaining('failed with failed migration: Migration "3_failing" failed'),
		],
		["labels", () => sql`select label from labels`, [{ label: "Printer's; $sql_script_text$" }]],
	]);
});

deploys.it("two files with one number fail the deploy, which names both and applies nothing", [], function* ({ deployFiles, sql }) {
	yield* outcomes([
		[
			"the deploy",
			() => deployFiles({ ...CREATE, "0001_seed_labels.ts": migrationThatRuns("insert into labels values ('Seeded')") }),
			"failed with duplicates migration: Migrations share a number: 1_create_labels and 1_seed_labels. Give each its own number",
		],
		["the table", () => sql`select to_regclass('labels') as name`, [{ name: null }]],
	]);
});
