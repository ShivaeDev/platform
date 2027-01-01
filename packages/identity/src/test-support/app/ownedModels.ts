import { Effect, type Layer, Schema } from "effect";
import { Model } from "effect/schema";
import type { SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { int8 } from "@shivaedev/sql/int8.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";
import { sharedWith } from "@shivaedev/sql/sharedWith.ts";

class Note extends Model.Class<Note>("OwnedDataNote")({
	id: Schema.Number,
	shareToken: serverOnly(Schema.String),
	title: Schema.String,
	userId: owner(Schema.String),
}) {}

class Bookmark extends Model.Class<Bookmark>("OwnedDataBookmark")({
	id: Schema.Number,
	title: Schema.String,
	userId: owner(Schema.NullOr(Schema.String)),
}) {}

class Conversation extends Model.Class<Conversation>("OwnedDataConversation")({ coachId: Schema.String, userId: owner(Schema.String) }) {}
class Album extends Model.Class<Album>("OwnedDataAlbum")({ id: Schema.Number, title: Schema.String, userId: owner(Schema.String) }) {}
class Memo extends Model.Class<Memo>("OwnedDataMemo")({ id: Schema.Number, text: Schema.String, userId: owner(Schema.String) }) {}

class Entry extends Model.Class<Entry>("OwnedDataEntry")({
	createdAt: Model.DateTimeInsertFromDate,
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	listId: bucket(Schema.String),
	note: Schema.NullOr(Schema.String),
	userId: owner(Schema.String),
}) {}

class Night extends Model.Class<Night>("OwnedDataNight")({
	asleepFor: Schema.NullOr(int8(Schema.BigInt)),
	id: Schema.Number,
	userId: owner(Schema.String),
}) {}

class Forgotten extends Model.Class<Forgotten>("OwnedDataForgotten")({
	editorId: Schema.NullOr(Schema.String),
	id: Schema.Number,
	ownerId: owner(Schema.String),
}) {}

class AccountSettings extends Model.Class<AccountSettings>("OwnedDataAccountSettings")({
	ownerId: owner(Schema.String),
	theme: Schema.String,
}) {}

class Phone extends Model.Class<Phone>("OwnedDataPhone")({ id: Schema.Number, userId: owner(Schema.String, { device: true }) }) {}
class Review extends Model.Class<Review>("OwnedDataReview")({ id: Schema.Number, reviewerId: owner(Schema.String) }) {}

class FlatMember extends Model.Class<FlatMember>("OwnedDataFlatMember")({
	flatId: sharedWith(Schema.String),
	userId: owner(Schema.String, { groupLosesIt: true }),
}) {}
class FlatItem extends Model.Class<FlatItem>("OwnedDataFlatItem")({
	addedBy: Schema.NullOr(Schema.String),
	flatId: sharedWith(Schema.String),
	id: Schema.Number,
}) {}

// The host keeps one entry per model, so each table gets a model of its own as an application's would.
function plain(table: string) {
	class Row extends Model.Class<Row>(`OwnedData ${table}`)({ id: Schema.Number, userId: owner(Schema.String) }) {}
	return defineRepository(Row, { table });
}

export const ownedModels = {
	accountSettings: defineRepository(AccountSettings, { idColumn: "ownerId", table: "account_settings" }),
	albums: defineRepository(Album, { keepsDeleted: true, table: "albums" }),
	archivedMemos: defineRepository(Memo, { table: "archived_memos" }),
	bookmarks: defineRepository(Bookmark, { table: "bookmarks" }),
	comments: plain("comments"),
	conversations: defineRepository(Conversation, { idColumn: "userId", table: "conversations" }),
	drafts: plain("drafts"),
	entries: defineRepository(Entry, { table: collection("entries", Schema.Number, { listId: Schema.String }) }),
	flatItems: defineRepository(FlatItem, { table: "flat_items" }),
	flatMembers: defineRepository(FlatMember, { idColumn: "userId", table: "flat_members" }),
	forgotten: defineRepository(Forgotten, { table: "forgotten" }),
	labels: plain("labels"),
	memos: defineRepository(Memo, { table: "memos" }),
	messages: plain("messages"),
	nights: defineRepository(Night, { table: "nights" }),
	notes: defineRepository(Note, { table: "notes" }),
	phones: defineRepository(Phone, { table: "phones" }),
	plans: plain("plans"),
	projects: plain("projects"),
	reviews: defineRepository(Review, { table: "reviews" }),
	revisions: plain("revisions"),
	tasks: plain("tasks"),
};

// Building a repository is what reports its model to the host, as an application's Layers do at startup.
export function reported(model: keyof typeof ownedModels) {
	const layer: Layer.Layer<never, never, SqlClient.SqlClient> = ownedModels[model].layer;
	return Effect.void.pipe(Effect.provide(layer));
}
