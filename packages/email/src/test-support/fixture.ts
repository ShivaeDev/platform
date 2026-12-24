import { Effect, Redacted, Schema } from "effect";
import { Migrator } from "effect/sql";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { defineEmailQueue } from "#server/defineEmailQueue.ts";

const Message = Schema.Union([
	Schema.Struct({ _tag: Schema.Literal("Confirm"), path: Schema.Redacted(Schema.String) }),
	Schema.Struct({ _tag: Schema.Literal("Reset"), path: Schema.Redacted(Schema.String) }),
]);
export const Emails = defineEmailQueue(
	Message,
	({ _tag, path }) =>
		Effect.succeed({
			action: { label: _tag, path: Redacted.value(path) },
			footer: { label: "Read the <help>", path: "/help?from=mail&about=links" },
			lines: ["Dear Alice,\nyou have an account."],
			subject: `${_tag} your account`,
			to: "alice@example.test",
		}),
	{ name: "story-email" },
);

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");

export const postgres = makePostgresTestLayer({
	migrations: { components: [pgBossSchema()], loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
