import { Effect } from "effect";
import { isMigrationFile } from "#naming/isMigrationFile.ts";
import { defineRule } from "#rule.ts";
import { authTables } from "#rules/stories/authTables.ts";
import { sqlTables } from "#rules/stories/sqlTables.ts";
import { type SqlText, sqlTexts } from "#rules/stories/sqlText.ts";

// Identity wraps every auth migration it generates in this DO block, lengthening the tag when the DDL contains it.
// The block counts only in a migration file, so application code cannot borrow it to reach auth storage.
const IDENTITY_MIGRATION = /^\s*do\s+\$auth_+migration\$/iu;

function identityMigration(query: SqlText): boolean {
	return isMigrationFile(query.file) && IDENTITY_MIGRATION.test(query.text);
}

export const authSql = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const queries = yield* sqlTexts(inputs);
			const tables = authTables(queries, identityMigration);
			return queries
				.filter((query) => !identityMigration(query) && sqlTables(query.text).some((table) => tables.has(table.name) && !table.userReference))
				.map((query) => ({
					file: query.file,
					line: query.line,
					message:
						"SQL accesses a table owned by Better Auth or matching its schema. Use platform's auth API (@shivaedev/identity) for account data; app migrations may only reference user(id) with ON DELETE CASCADE or ON DELETE SET NULL. Only the auth migrations Identity generates manage auth storage.",
				}));
		}),
	description: "Apps reference user IDs by foreign key and use identity for account data.",
	id: "boundaries/auth-sql",
});
