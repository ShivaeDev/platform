import { expect } from "vitest";
import { authSql } from "@shivaedev/quality/rules/stories/authSql.ts";
import { authStorage } from "#quality/test-support/authStorage.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

ruleKit.it(
	"SQL expressions may read auth-named columns from app tables",
	[
		repositoryHas(authStorage.file, {
			content: [
				'SELECT extract(epoch FROM "session") FROM notes;',
				'SELECT substring("account" FROM 1 FOR 2) FROM notes;',
				'SELECT trim("verification" FROM "user") FROM notes;',
				'SELECT overlay("account" placing "user" FROM "session") FROM notes;',
				'SELECT extract(epoch FROM (SELECT "session" FROM notes)) FROM notes;',
			].join("\n"),
			path: "src/observations.sql",
		}),
	],
	function* ({ check }) {
		expect(yield* check(authSql, { owners: authStorage.owners })).toStrictEqual([]);
	},
);

ruleKit.it(
	"ONLY still reaches auth tables when its target is parenthesized",
	[
		repositoryHas(
			authStorage.file,
			{
				content: [
					'sql`SELECT * FROM ONLY (public."user")`;',
					'sql`DELETE FROM ONLY ("session") WHERE expired`;',
					"sql`UPDATE ONLY (public.account) SET token = NULL`;",
				].join("\n"),
				path: "src/users.ts",
			},
			{ content: 'SELECT * FROM ONLY (public."verification");', path: "src/verification.sql" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(authSql, { owners: authStorage.owners });
		expect(findings.map((finding) => finding.file)).toStrictEqual(["src/users.ts", "src/users.ts", "src/users.ts", "src/verification.sql"]);
	},
);

ruleKit.it(
	"nested queries, joins and data-changing CTEs still reach auth storage",
	[
		repositoryHas(authStorage.file, {
			content: [
				'sql`SELECT (SELECT id FROM "session") FROM notes`;',
				"sql`SELECT extract(epoch FROM (SELECT created_at FROM account)) FROM notes`;",
				"sql`SELECT * FROM (SELECT * FROM verification) AS records`;",
				'sql`SELECT * FROM (notes JOIN public."user" USING (id))`;',
				'sql`WITH removed AS (DELETE FROM "session" RETURNING id) SELECT * FROM removed`;',
			].join("\n"),
			path: "src/users.ts",
		}),
	],
	function* ({ check }) {
		const findings = yield* check(authSql, { owners: authStorage.owners });
		expect(findings.map((finding) => finding.line)).toStrictEqual([1, 2, 3, 4, 5]);
	},
);
