import { authSql } from "#rules/stories/authSql.ts";
import { domainOutcomes } from "#rules/stories/domainOutcomes.ts";
import { durableEvents, durableSessions, identityMigration } from "#test/consumerHeuristics.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"auth-sql accepts durable agent sessions and Identity's own migration while keeping auth sessions private",
	[repositoryHas(...durableSessions)],
	function* ({ check, locations }) {
		yield* check(authSql);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/leak.ts:1"]));
	},
);

ruleStory.it(
	"domain-outcomes accepts a domain event schema's tag and durable history tag reads",
	[repositoryHas(durableEvents)],
	function* ({ check, findings }) {
		yield* check(domainOutcomes);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	},
);

ruleStory.it(
	"auth-sql recognizes renamed auth tables from schema columns and preserves unrelated schema-qualified sessions",
	[
		repositoryHas(
			{
				content:
					"CREATE TABLE logins (id text, token text, user_id text, expires_at timestamp); CREATE TABLE agents.session (id text, history jsonb);",
				path: "src/schema.sql",
			},
			{ content: "sql`SELECT token FROM logins`; sql`SELECT history FROM agents.session`;", path: "src/reads.ts" },
		),
	],
	function* ({ check, locations }) {
		yield* check(authSql);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/reads.ts:1", "src/schema.sql:1"]));
	},
);

ruleStory.it(
	"auth-sql keeps a table Identity's migration creates private even without Better Auth's column signatures",
	[
		repositoryHas(
			{
				content: identityMigration('"oauthClient" ("id" text not null primary key, "clientSecret" text)'),
				path: "src/server/migrations/0006_oauth.ts",
			},
			{ content: 'sql`SELECT "clientSecret" FROM "oauthClient"`;', path: "src/clients.ts" },
		),
	],
	function* ({ check, locations }) {
		yield* check(authSql);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/clients.ts:1"]));
	},
);

ruleStory.it(
	"auth-sql reports Identity's DO block outside a migration file",
	[
		repositoryHas(
			{ content: identityMigration('"user" (id text, email text, emailVerified boolean)'), path: "src/server/migrations/0001_auth.ts" },
			{ content: 'sql.unsafe(`do $auth_migration$\nbegin\ndelete from "user";\nend;\n$auth_migration$;`);', path: "src/leak.ts" },
		),
	],
	function* ({ check, locations }) {
		yield* check(authSql);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/leak.ts:1"]));
	},
);
