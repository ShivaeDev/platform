import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

// The owner is what puts the photos into the copy of an account's data and erases them with it.
export class StoredPhoto extends Model.Class<StoredPhoto>("StoredPhoto")({
	bytes: Model.Field({
		insert: Schema.Uint8Array,
		json: Schema.Uint8ArrayFromBase64,
		select: Schema.Uint8Array,
		update: Schema.Uint8Array,
	}),
	createdAt: Schema.Date,
	height: Schema.Int,
	id: Model.Field({ json: Schema.String, select: Schema.String, update: Schema.String }),
	// An entry of the app has the photo. Until then only the person who added it sees it.
	kept: Schema.Boolean,
	ownerId: owner(Schema.String),
	width: Schema.Int,
}) {}

export const StoredPhotos = defineRepository({
	id: "@shivaedev/photos/StoredPhotos",
	initialize: makeRepository(StoredPhoto, { tableName: "photos" }),
});
