import { queueSql } from "#rules/stories/queueSql.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/server/jobs.ts": `import { WelcomeEmail } from "./queues.ts";

export const welcome = (userId: string) => WelcomeEmail.enqueue({ userId });
export const pending = (sql: SqlClient) => sql\`select count(*)::int as count from pgboss.job\`; // reported
export const installed = (sql: SqlClient) => sql\`select to_regclass('pgboss.job')::text as "table"\`; // reported
export const stuck = (sql: SqlClient, table: string) => sql\`select id from pgboss.\${sql(table)}\`; // reported
export const hurry = (pool: Pool) => pool.query('update "pgboss"."queue" set expire_seconds = 1'); // reported
export const older = pgBossPackage.pgboss.schema - 1;
export const schemas = (sql: SqlClient) => sql\`select nspname from pg_namespace where nspname = 'pgboss'\`;
export const outdated = "The schema pgboss. is too old";
`,
	"src/server/migrations/0004_purge.sql": `begin; // reported
DELETE FROM PGBOSS.job;
commit;
`,
};

ruleStory.it(
	"an app reaches its jobs through its queues and never through the queue's own tables",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(queueSql);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
