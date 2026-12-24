import { Config, DateTime, Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { errorOfRequest } from "@shivaedev/admin/server/appErrors.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { FeedbackEntry, type Sent } from "#feedbackEntry.ts";

const PAGE_SIZE = 25;
const Stored = Schema.Struct({ id: FeedbackEntry.fields.id });

export const keepEntry = Effect.fn("Feedback.keepEntry")(function* ({ crash, path, steps, text }: Schema.Struct<typeof Sent>["Type"]) {
	const { email, id, name } = yield* SessionUser;
	const errorId = crash === undefined ? undefined : yield* errorOfRequest(crash);
	const appVersion = yield* Effect.orDie(Config.option(Config.String("RAILWAY_GIT_COMMIT_SHA")));
	const sentAt = DateTime.toDateUtc(yield* DateTime.now);
	const [stored] = yield* readSql(Stored)`insert into feedback (user_id, from_name, from_email, path, text, sent_at, steps, app_version, error_id)
		values (${id}, ${name}, ${email}, ${path}, ${text.trim()}, ${sentAt}, ${steps}, ${Option.getOrNull(appVersion)}, ${errorId ?? null})
		returning id`;
	return stored?.id;
});

export const entryById = Effect.fn("Feedback.entryById")(function* (id: string) {
	const [entry] = yield* readSql(FeedbackEntry)`select id, from_name, from_email, path, text, sent_at, steps, app_version, error_id
		from feedback where id = ${id}`;
	return Option.fromUndefinedOr(entry);
});

export const entriesPage = Effect.fn("Feedback.entriesPage")(function* (cursor: string | undefined) {
	const sql = yield* SqlClient.SqlClient;
	const older = cursor === undefined ? sql`true` : sql`(sent_at, id) < (select sent_at, id from feedback where id = ${cursor})`;
	const rows = yield* readSql(FeedbackEntry)`select id, from_name, from_email, path, text, sent_at, steps, app_version, error_id
		from feedback where ${older} order by sent_at desc, id desc limit ${PAGE_SIZE + 1}`;
	const entries = rows.slice(0, PAGE_SIZE);
	return { entries, next: rows.length > PAGE_SIZE ? Option.fromUndefinedOr(entries.at(-1)?.id) : Option.none<string>() };
});

export const entriesAboutErrors = readSql(FeedbackEntry)`select id, from_name, from_email, path, text, sent_at, steps, app_version, error_id
	from feedback where error_id in (select id from app_errors) order by sent_at desc, id desc limit 200`;
