import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

class StoredEntry extends Model.Class<StoredEntry>("StoredEntry")({
	published: Schema.Boolean,
	shownTo: Schema.NullOr(Schema.String),
	title: Schema.String,
	writer: owner(Schema.String),
}) {}

export const StoredEntries = defineRepository({
	id: "@shivaedev/photos/test/StoredEntries",
	initialize: makeRepository(StoredEntry, { idColumn: "title", tableName: "entries" }),
});
