import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { readSql } from "#readSql.ts";
import { makeRepository } from "#repository.ts";
import { onPostgres } from "#test/engines.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

const Room = Schema.Literals(["K", "S"]).transform(["kitchen", "study"]);
const Shelfmark = Schema.Literals(["B1", "B2"]).transform([1, 2]);

class Book extends Model.Class<Book>("Book")({
	id: Shelfmark,
	room: bucket(Room),
	title: Schema.String,
}) {}

const ShelvedBook = Schema.Struct({ id: Shelfmark, room: Book.fields.room, title: Book.fields.title });

const shelvedBooksEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const table = uniqueTable("shelved_books");
	yield* ownTable(sql, table, sql`id text primary key, room text not null, title text not null`);
	const books = collection(table, Shelfmark, { room: Book.fields.room });
	return { books, rows: yield* makeRepository(Book, { collection: books }), sql, table };
});

export const shelvedBooks = storyKit({
	...onPostgres,
	create: shelvedBooksEngine,
	name: "PostgreSQL books with a stored shelfmark",
	stages: ["rows"],
	verbs: ({ books, sql, table }) => ({
		bookNumbered: (id: typeof Shelfmark.Type) => readSql(ShelvedBook)`select id, room, title from ${sql(table)} where id = ${books.item(id)}`,
		booksIn: (room: typeof Room.Type) =>
			readSql(ShelvedBook)`select id, room, title from ${sql(table)} where room = ${books.bucket.room(room)} order by id`,
		booksWithoutTheirRoom: () =>
			readSql(ShelvedBook)`select id, title from ${sql(table)}`.pipe(
				Effect.catchTag("SchemaError", ({ message }) => Effect.succeed(`refused: ${message}`)),
			),
	}),
});

export function booksShelved(kitchenTitle: string, studyTitle: string) {
	return shelvedBooks.trait("rows", `book 1, "${kitchenTitle}", stands in the kitchen and book 2, "${studyTitle}", in the study`, ({ rows }) =>
		rows.insertMany([
			{ id: 1, room: "kitchen", title: kitchenTitle },
			{ id: 2, room: "study", title: studyTitle },
		]),
	);
}
