import { authSql } from "#rules/stories/authSql.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const TABLES = `do $auth_migration$
begin
CREATE TABLE "user" (id text, email text, emailVerified boolean);
CREATE TABLE account (id text, accountId text, providerId text, userId text);
CREATE TABLE session (id text, token text, userId text, expiresAt timestamp);
CREATE TABLE verification (id text, identifier text, value text, expiresAt timestamp);
end;
$auth_migration$;
`;

const ACCOUNTS = {
	content: `sql\`SELECT * FROM "user"\`; // reported
sql\`SELECT * FROM notes, public.session\`; // reported
sql\`SELECT n.id FROM notes n JOIN public."user" u ON u.id = n.owner\`; // reported
sql\`SELECT * FROM (notes JOIN public."user" USING (id))\`; // reported
sql\`SELECT * FROM ONLY (public."user")\`; // reported
sql\`SELECT * FROM (SELECT * FROM verification) AS records\`; // reported
sql\`SELECT (SELECT id FROM "session") FROM notes\`; // reported
sql\`SELECT extract(epoch FROM (SELECT created_at FROM account)) FROM notes\`; // reported
sql\`SELECT trim(name) FROM "user"\`; // reported
sql\`WITH removed AS (DELETE FROM "session" RETURNING id) SELECT * FROM removed\`; // reported
sql\`DELETE FROM \${sql("session")}\`; // reported
sql\`UPDATE ONLY (public.account) SET token = NULL\`; // reported
sql\`ALTER TABLE "user" ADD COLUMN role text\`; // reported
sql.unsafe("TRUNCATE verification"); // reported
query("CREATE INDEX email_idx ON public.user (email)"); // reported
db.query({ text: "DELETE FROM verification" }); // reported
sql\`GRANT SELECT ON notes, public.session TO app_role\`; // reported
sql\`REVOKE ALL ON TABLE public."user" FROM app_role\`; // reported

yield* auth.findUser(userId);
sql\`SELECT session, account FROM orders ORDER BY session, account\`;
sql\`UPDATE orders SET paid = true, session = NULL WHERE note = 'copied from session'\`;
sql\`SELECT extract(epoch FROM "session") FROM notes\`;
sql\`SELECT extract(epoch FROM (SELECT "session" FROM notes)) FROM notes\`;
sql\`SELECT substring("account" FROM 1 FOR 2) FROM notes\`;
sql\`SELECT trim("verification" FROM "user") FROM notes\`;
sql\`SELECT overlay("account" placing "user" FROM "session") FROM notes\`;
sql\`GRANT SELECT ON orders TO "session", "user"\`;
sql\`REVOKE ALL ON TABLE orders FROM "account", "verification"\`;
sql\`GRANT USAGE ON SCHEMA "session", "account" TO app_role\`;
sql\`REVOKE EXECUTE ON FUNCTION app_total, public."account" FROM app_role\`;
sql\`CREATE INDEX notes_idx ON notes(id); GRANT USAGE ON SCHEMA "session", "account" TO app_role\`;
`,
	path: "src/accounts.ts",
};

const FOREIGN_KEYS = {
	content: `sql\`CREATE TABLE notes (user_id text REFERENCES "user" (id) ON DELETE CASCADE)\`;
sql\`ALTER TABLE notes ADD FOREIGN KEY (user_id) REFERENCES public."user" ("id") ON DELETE SET NULL\`;
sql\`CREATE TABLE notes (user_id text REFERENCES "user" (id))\`; // reported
sql\`CREATE TABLE notes (user_id text REFERENCES "user" (id) ON DELETE RESTRICT)\`; // reported
sql\`CREATE TABLE notes (user_id text REFERENCES "user" (email) ON DELETE CASCADE)\`; // reported
sql\`CREATE TABLE notes (user_id text REFERENCES "user" (id, email) ON DELETE CASCADE)\`; // reported
sql\`CREATE TABLE notes (account_id text REFERENCES "account" (id) ON DELETE CASCADE)\`; // reported
`,
	path: "src/server/migrations/0003_notes.ts",
};

ruleStory.it(
	"boundaries/auth-sql reports every SQL statement that reaches an auth table even in a block that looks like Identity's migration, and accepts Identity's migrations, a foreign key to the user that cascades or clears, and tables and columns that share a name",
	[
		repositoryHas(
			{ content: TABLES, path: "src/server/migrations/0001_auth.sql" },
			{ content: TABLES.replaceAll("CREATE TABLE", "ALTER TABLE"), path: "src/server/migrations/0002_auth.sql" },
			ACCOUNTS,
			FOREIGN_KEYS,
			{ content: "do $auth_migration$\nbegin\nDELETE FROM session;\nend;\n$auth_migration$;\n", path: "src/purge.sql" },
		),
	],
	function* ({ check, locations }) {
		yield* check(authSql);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual([...markedLines(ACCOUNTS, FOREIGN_KEYS), "src/purge.sql:1"]));
	},
);
