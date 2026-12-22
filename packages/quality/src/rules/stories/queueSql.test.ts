import { queueSql } from "#rules/stories/queueSql.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const JOBS = {
	content: `sql\`DELETE FROM pgboss.job\`; // reported
sql\`SELECT * FROM "pgboss"."job"\`; // reported
sql\`DELETE FROM pgboss.\${sql("job")}\`; // reported
sql.unsafe("TRUNCATE TABLE pgboss.queue"); // reported
query("DELETE FROM " + "pgboss.job"); // reported
const oldest = \`SELECT * -- reported
FROM pgboss.job\`;

yield* WelcomeEmail.enqueue({ userId });
sql\`SELECT * FROM app_jobs\`;
const example = "sql\`DELETE FROM pgboss.job\`";
`,
	path: "src/jobs.ts",
};

ruleStory.it(
	"boundaries/queue-sql reports SQL that reads or purges the queue's own tables, however it is written, and accepts queue definitions and the app's tables",
	[repositoryHas(JOBS, { content: "DELETE FROM PGBOSS.job;\n", path: "src/purge.sql" })],
	function* ({ check, locations }) {
		yield* check(queueSql);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual([...markedLines(JOBS), "src/purge.sql:1"]));
	},
);
