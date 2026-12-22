import { authSql } from "#rules/stories/authSql.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"packages/legacy/src/server/migrations/0001_init.sql": `-- CreateTable // reported
CREATE TABLE "Users" (
	"id" TEXT NOT NULL,
	"email" TEXT NOT NULL,
	"email_verified" BOOLEAN NOT NULL,
	CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Accounts" ("id" TEXT NOT NULL, "account_id" TEXT NOT NULL, "provider_id" TEXT NOT NULL, "user_id" TEXT NOT NULL);
CREATE TABLE "Sessions" ("id" TEXT NOT NULL, "expires_at" TIMESTAMP(3) NOT NULL, "token" TEXT NOT NULL, "user_id" TEXT NOT NULL);
CREATE TABLE "Verifications" ("id" TEXT NOT NULL, "identifier" TEXT NOT NULL, "value" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL);
`,
	"packages/legacy/src/server/migrations/0002_drop.ts": `export const people = sql\`select id from "Users"\`; // reported
export const accounts = sql.unsafe('drop table if exists drafts, "Accounts" cascade;'); // reported
export const sessions = sql.unsafe('drop table if exists "Sessions";'); // reported
export const verifications = sql.unsafe('drop table "Verifications"'); // reported
export const drafts = sql\`select * from users\`;
`,
	"src/server/accounts.ts": `import type { SqlClient } from "effect/sql/SqlClient";

export const account = (sql: SqlClient, email: string) => sql\`select id, name from "user" where email = \${email}\`; // reported
export const changedBy = (sql: SqlClient) => sql<{ name: string }>\`select u.name from orders o // reported
	left join "user" u on u.id = o.changed_by\`;
export const known = (sql: SqlClient) => sql\`and exists (select 1 from session)\`; // reported
export const client = (pool: Pool) => pool.query('SELECT "clientSecret" FROM "oauthClient"'); // reported
export const expire = (pool: Pool) => pool.query("with old as (select id from session) select * from old"); // reported
export const signOut = (pool: Pool, id: string) => pool.query("delete from session where id = $1", [id]); // reported
export const promote = (pool: Pool, id: string) => pool.query(\`update "user" set role = 'admin' where id = '\${id}'\`); // reported
export const invite = (pool: Pool) => pool.query(\`insert into "user" (id, name) values ('1', 'Ada')\`); // reported
export const signOutAll = (pool: Pool) => pool.query("truncate session"); // reported
export const rename = (pool: Pool) => pool.query('alter table "user" rename to members'); // reported

export const agents = (sql: SqlClient) => sql\`select n.id from notes n join agents.session session on session.id = n.session_id\`;
export const notes = (sql: SqlClient) => sql\`select session from notes where source = 'copied from session' -- not from session\`;
export const button = "Update session settings";
export const forgotten = "This removes your data from session storage";
`,
	"src/server/migrations/0001_auth.ts": `export const auth = (sql: SqlClient) =>
	sql.unsafe(\`do $auth_migration$
begin
create table "user" ("id" text not null primary key, "email" text not null unique);
create table "session" ("id" text not null primary key, "userId" text not null references "user" ("id") on delete cascade);
create table if not exists "oauthClient" ("id" text not null primary key, "clientSecret" text);
create index "session_userId_idx" on "session" ("userId");
end;
$auth_migration$;\`);
`,
	"src/server/migrations/0002_orders.ts": `export const orders = (sql: SqlClient) => sql\`create table orders (
	id text primary key,
	changed_by text references "user" (id) on delete set null,
	placed_by text not null references "user"("id") ON DELETE CASCADE
)\`;
export const drafts = (sql: SqlClient) => sql\`create table drafts (user_id text references "user" (id))\`; // reported
export const reviews = (sql: SqlClient) => sql\`create table reviews (user_id text references "user" (id) on delete restrict)\`; // reported
export const mails = (sql: SqlClient) => sql\`create table mails (email text references "user" (email) on delete cascade)\`; // reported
export const visits = (sql: SqlClient) => sql\`create table visits (session_id text references session (id) on delete cascade)\`; // reported
export const roles = (sql: SqlClient) => sql\`alter table "user" add column role text\`; // reported
export const sessions = (sql: SqlClient) => sql\`create index session_role on "session" (role)\`; // reported
export const agentSessions = (sql: SqlClient) => sql\`create table agents.session (id text primary key, agent_id text not null, history jsonb not null)\`;
`,
	"src/server/purge.ts": `export const purge = (sql: SqlClient) =>
	sql.unsafe(\`do $auth_migration$ // reported
begin
truncate table "session";
end;
$auth_migration$;\`);
`,
};

ruleStory.it(
	"an app keeps out of the tables that Better Auth owns, whatever they are called, and only points a foreign key at its users",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(authSql);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
