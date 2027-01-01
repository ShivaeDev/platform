import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

const Shelfmark = Schema.Literals(["B1", "B2"]).transform([1, 2]);

export class Book extends Model.Class<Book>("Book")({
	id: Shelfmark,
	room: bucket(Schema.Literals(["K", "S"]).transform(["kitchen", "study"])),
	title: Schema.String,
}) {}

export const bookKeys = collection("books", Shelfmark, { room: Book.fields.room });

export const books = sqlStory({
	name: "books whose table holds short codes",
	repositories: Effect.all({ books: makeRepository(Book, { table: bookKeys }) }),
	tables: "create table books (id text primary key, room text not null, title text not null)",
	verbs: {},
});

export const twoBooks = books.trait("rows", "Baking bread is book 1 in the kitchen, Tax law book 2 in the study", ({ repositories }) =>
	repositories.books.insertMany([
		{ id: 1, room: "kitchen", title: "Baking bread" },
		{ id: 2, room: "study", title: "Tax law" },
	]),
);
