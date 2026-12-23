import { Effect, Layer, Order, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeRepository } from "#repository.ts";
import { announcedKeys } from "#test/announcedKeys.ts";
import { onPostgres } from "#test/engines.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

class Bookmark extends Model.Class<Bookmark>("Bookmark")({
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	url: Schema.String,
	userId: bucket(Schema.String),
}) {}

const collectionTableEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const tableName = uniqueTable("bookmarks");
	yield* ownTable(sql, tableName, sql`id integer generated always as identity primary key, "userId" text not null, url text not null`);
	const keys = collection(tableName, Schema.Number, { userId: Schema.String });
	const spans = yield* spanRecorder;
	const announced = announcedKeys();
	return {
		announced: announced.keys,
		bookmarks: yield* makeRepository(Bookmark, { collection: keys }),
		ids: new Map<string, number>(),
		observed: Layer.merge(announced.layer, spans.layer),
		spans,
		sql,
		tableName,
	};
});

export const collectionTable = storyKit({
	...onPostgres,
	create: collectionTableEngine,
	name: "PostgreSQL repository named by its collection",
	stages: [],
	verbs: (engine, story) => {
		function named(value: string) {
			return value.replaceAll(engine.tableName, "bookmarks");
		}
		return {
			announcedKeys: () => Effect.sync(() => [...new Set(engine.announced.map((key) => named(String(key))))].toSorted(Order.String)),
			found: (url: string) => {
				story.tell(`the repository reads the bookmark for ${url} by its id`);
				return Effect.map(engine.bookmarks.findById(engine.ids.get(url) ?? -1), (bookmark) => ({ url: bookmark.url, userId: bookmark.userId })).pipe(
					Effect.provide(engine.observed),
				);
			},
			repositorySpans: () => Effect.map(engine.spans.names(), (names) => names.filter((name) => name.startsWith(`${engine.tableName}.`)).map(named)),
			save: (userId: string, url: string) => {
				story.tell(`the repository built from only the bookmarks collection saves ${url} for ${userId}`);
				return engine.bookmarks.insert({ url, userId }).pipe(
					Effect.tap(({ id }) => Effect.sync(() => engine.ids.set(url, id))),
					Effect.provide(engine.observed),
				);
			},
			storedRows: () =>
				Effect.map(
					engine.sql<{ readonly url: string; readonly userId: string }>`select "userId", url from ${engine.sql(engine.tableName)} order by id`,
					(rows) => rows.map(({ url, userId }) => ({ url, userId })),
				),
		};
	},
});
