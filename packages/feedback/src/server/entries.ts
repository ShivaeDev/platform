import { Config, DateTime, Effect, Option, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { errorOfRequest } from "@shivaedev/admin/server/appErrors.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { FeedbackEntry, type Sent } from "#feedbackEntry.ts";
import { feedbackKeys } from "#feedbackKeys.ts";

const PAGE_SIZE = 25;

// The owner is what exports the entries with an account and erases them with it.
class StoredEntry extends Model.Class<StoredEntry>("StoredEntry")({
	...FeedbackEntry.fields,
	id: Model.Field({ json: Schema.String, select: Schema.String, update: Schema.String }),
	userId: owner(Schema.String),
}) {}

export const FeedbackEntries = defineRepository({
	id: "@shivaedev/feedback/FeedbackEntries",
	initialize: makeRepository(StoredEntry, { collection: feedbackKeys }),
});

export const keepEntry = Effect.fn("Feedback.keepEntry")(function* ({ crash, path, steps, text }: Schema.Struct<typeof Sent>["Type"]) {
	const { email, id, name } = yield* SessionUser;
	const errorId = crash === undefined ? undefined : yield* errorOfRequest(crash);
	const appVersion = Option.getOrNull(yield* Effect.orDie(Config.option(Config.String("RAILWAY_GIT_COMMIT_SHA"))));
	const entries = yield* FeedbackEntries;
	return yield* entries.insert({
		appVersion,
		errorId: errorId ?? null,
		fromEmail: email,
		fromName: name,
		path,
		sentAt: yield* DateTime.now,
		steps,
		text: text.trim(),
		userId: id,
	});
});

export const entriesPage = Effect.fn("Feedback.entriesPage")(function* (cursor: string | undefined) {
	const sql = yield* SqlClient.SqlClient;
	const older = cursor === undefined ? sql`true` : sql`(sent_at, id) < (select sent_at, id from feedback where id = ${cursor})`;
	const rows = yield* readSql(FeedbackEntry)`select id, from_name, from_email, path, text, sent_at, steps, app_version, error_id
		from feedback where ${anyone} and done_at is null and ${older} order by sent_at desc, id desc limit ${PAGE_SIZE + 1}`;
	const entries = rows.slice(0, PAGE_SIZE);
	return { entries, next: rows.length > PAGE_SIZE ? Option.fromUndefinedOr(entries.at(-1)?.id) : Option.none<string>() };
});

export const entriesAboutErrors = readSql(FeedbackEntry)`select id, from_name, from_email, path, text, sent_at, steps, app_version, error_id
	from feedback where ${anyone} and done_at is null and error_id in (select id from app_errors) order by sent_at desc, id desc limit 200`;

// The row stays, because what a person wrote is in their export until their account is deleted.
export const markDone = Effect.fn("Feedback.markDone")(function* (id: string) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`update feedback set done_at = ${yield* DateTime.nowAsDate} where ${anyone} and id = ${id}`;
});
