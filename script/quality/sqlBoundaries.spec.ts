import { expect } from "vitest";
import { authSql } from "@shivaedev/quality/rules/stories/authSql.ts";
import { queueSql } from "@shivaedev/quality/rules/stories/queueSql.ts";
import { authStorage } from "#quality/test-support/authStorage.ts";
import sqlInputs from "#quality/test-support/fixtures/story-sql.json" with { type: "json" };
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

ruleKit.it(
	"an app author cannot purge queues through SQL in source, specs or test-support",
	[
		repositoryHas(
			authStorage.file,
			{ content: "sql`delete from pgboss.job`;", path: "src/jobs.ts" },
			{ content: 'sql.unsafe("truncate table pgboss.queue");', path: "src/jobs.spec.ts" },
			{ content: 'sql`select * from "pgboss"."job"`;', path: "src/test-support/jobs.ts" },
			{ content: "DELETE FROM PGBOSS.job;", path: "src/purge.sql" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(queueSql);
		expect(findings.map((finding) => finding.file)).toStrictEqual(["src/jobs.spec.ts", "src/jobs.ts", "src/test-support/jobs.ts", "src/purge.sql"]);
		expect(findings[0]?.message).toContain("no queue-purge API by design");
	},
);

ruleKit.it(
	"an app uses its queue definitions without inspecting queue storage",
	[
		repositoryHas(
			authStorage.file,
			{ content: "yield* WelcomeEmail.enqueue({ userId });", path: "src/jobs.ts" },
			{ content: 'sql`select * from app_jobs`; const source = "sql`delete from pgboss.job`";', path: "src/test-support/jobs.ts" },
		),
	],
	function* ({ check }) {
		expect(yield* check(queueSql)).toStrictEqual([]);
	},
);

ruleKit.it(
	"queue SQL remains private through interpolation and multiline strings",
	[repositoryHas(authStorage.file, { content: sqlInputs.queueInterpolation, path: "src/jobs.ts" })],
	function* ({ check }) {
		const findings = yield* check(queueSql);
		expect(findings.map((finding) => finding.line)).toStrictEqual([1, 1, 2]);
	},
);

ruleKit.it(
	"an app author cannot access Better Auth tables through SQL",
	[
		repositoryHas(
			authStorage.file,
			{ content: 'sql`select * from "user"`; sql`update public.account set token = null`;', path: "src/users.ts" },
			{ content: 'sql`delete from "session"`;', path: "src/users.spec.ts" },
			{ content: 'sql.unsafe("truncate verification");', path: "src/test-support/users.ts" },
			{ content: 'ALTER TABLE "user" ADD COLUMN role text;', path: "src/auth.sql" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(authSql, { owners: authStorage.owners });
		expect(findings.map((finding) => finding.file)).toStrictEqual([
			"src/test-support/users.ts",
			"src/users.spec.ts",
			"src/users.ts",
			"src/users.ts",
			"src/auth.sql",
		]);
		expect(findings[0]?.message).toContain("Use platform's auth API");
	},
);

ruleKit.it(
	"the auth owner and its migrations can manage auth storage while apps use the auth API",
	[
		repositoryHas(
			authStorage.file,
			{ content: 'sql`select * from "user"`;', path: "platform/auth/adapter.ts" },
			{ content: 'create table "session" (id text);', path: "platform/migrations/0001.sql" },
			{ content: "yield* auth.findUser(userId); sql`select session, account from orders where title = 'user'`;", path: "src/users.ts" },
		),
	],
	function* ({ check }) {
		expect(
			yield* check(authSql, {
				owners: [
					...authStorage.owners,
					{ glob: "platform/auth/**", reason: "The auth implementation and its migrations own auth storage." },
					{ glob: "platform/migrations/**", reason: "The auth implementation and its migrations own auth storage." },
				],
			}),
		).toStrictEqual([]);
	},
);

ruleKit.it(
	"auth ownership does not excuse app SQL and joins reach auth storage too",
	[
		repositoryHas(
			authStorage.file,
			{ content: 'sql`select * from "user"`;', path: "platform/auth/adapter.ts" },
			{
				content: sqlInputs.authInterpolation,
				path: "src/users.ts",
			},
		),
	],
	function* ({ check }) {
		const findings = yield* check(authSql, {
			owners: [...authStorage.owners, { glob: "platform/auth/**", reason: "This adapter implements auth storage." }],
		});
		expect(findings.map((finding) => finding.line)).toStrictEqual([1, 1]);
	},
);

ruleKit.it(
	"auth storage stays private in comma joins, references and index declarations",
	[
		repositoryHas(authStorage.file, {
			content:
				'query("select * from notes, public.session"); query("create index email_idx on public.user (email)"); query("alter table notes add foreign key (owner) references account (id)"); db.query({ text: "delete from verification" }); db.prepare("select * from user");',
			path: "src/notes.ts",
		}),
	],
	function* ({ check }) {
		const findings = yield* check(authSql, { owners: authStorage.owners });
		expect(findings.map((finding) => finding.line)).toStrictEqual([1, 1, 1, 1, 1]);
	},
);
