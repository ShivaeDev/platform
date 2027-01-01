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
			heading: "Welcome <back>",
			lines: [{ bold: "Al & Bo", rest: " wrote:" }, "Dear Alice,\nyou have an account."],
			subject: `${_tag}\r\nyour account`,
			to: "alice@example.test",
		}),
	{ name: "story-email" },
);

export const look = {
	dark: { background: "#0c0a0d", button: "#ff9f88", buttonText: "#2b171c", card: "#171419", quietText: "#b5a9b1", text: "#f5eee8" },
	icon: "/icon.png?size=192&for=mail",
	light: { background: "#fbf7f3", button: "#ff8f78", buttonText: "#3b171c", card: "#fffffe", quietText: "#6b5c66", text: "#1c141b" },
	name: "Salt & Pepper",
};

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");

export const postgres = makePostgresTestLayer({
	migrations: { components: [pgBossSchema()], loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
