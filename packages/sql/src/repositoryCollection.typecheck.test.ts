import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { expectTypeOf } from "vitest";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { makeRepository } from "#test/makeRepository.ts";

class Bookmark extends Model.Class<Bookmark>("Bookmark")({
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	url: Schema.String,
	userId: bucket(Schema.String),
}) {}

class Setting extends Model.Class<Setting>("Setting")({
	key: Schema.String,
	value: Schema.String,
}) {}

const bookmarks = collection("bookmarks", Schema.Number, { userId: Schema.String });

makeRepository(Bookmark, { table: bookmarks });
makeRepository(Bookmark, { table: "bookmarks" });

const program = Effect.map(makeRepository(Bookmark, { table: bookmarks }), (repository) => repository.findById);
expectTypeOf<Parameters<Effect.Success<typeof program>>[0]>().toEqualTypeOf<number>();
makeRepository(Setting, { idColumn: "key", table: "settings" });

class Tag extends Model.Class<Tag>("Tag")({
	id: Schema.Number,
	slug: Schema.String,
}) {}

const byDefault = Effect.map(makeRepository(Tag, { table: "tags" }), (repository) => repository.findById);
expectTypeOf<Parameters<Effect.Success<typeof byDefault>>[0]>().toEqualTypeOf<number>();
const bySlug = Effect.map(makeRepository(Tag, { idColumn: "slug", table: "tags" }), (repository) => repository.findById);
expectTypeOf<Parameters<Effect.Success<typeof bySlug>>[0]>().toEqualTypeOf<string>();
