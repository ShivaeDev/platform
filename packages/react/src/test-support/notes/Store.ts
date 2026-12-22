import { Context, type Effect, type Option, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";
import { fieldRejection } from "@shivaedev/contract/rejection.ts";
import type { AuthUnavailable, Conflict, Forbidden, NotFound, TooManyRequests } from "@shivaedev/errors/taxonomy.ts";

export const Item = Schema.Struct({
	id: Schema.String,
	text: Schema.NonEmptyString.annotate({ message: "Write something or remove this line" }),
});

export class Note extends Schema.Class<Note>("Note")({
	id: Schema.Int,
	items: Schema.Array(Item),
	notebook: Schema.Literals(["Home", "Work"]),
	pinned: Schema.Boolean,
	text: Schema.String,
	title: Schema.String,
	version: Schema.Int,
}) {}

export const NoteDraft = Schema.Struct({
	items: Note.fields.items,
	notebook: Note.fields.notebook,
	title: Schema.Trim.check(Schema.isNonEmpty({ message: "Give your note a title" })),
});

export class TitleTaken extends Schema.TaggedError<TitleTaken>()("TitleTaken", fieldRejection(NoteDraft, ["title"])) {}

export class ItemRepeated extends Schema.TaggedError<ItemRepeated>()("ItemRepeated", { index: Schema.Int, message: Schema.String }) {}

export class NoteLocked extends Schema.TaggedError<NoteLocked>()("NoteLocked", { message: Schema.String }) {}

export class NoteSyncing extends Schema.TaggedError<NoteSyncing>()("NoteSyncing", { message: Schema.String }) {
	get isTransient(): true {
		return true;
	}
}

// The database does not answer. A second try can succeed, so the host words it as an outage.
export class StoreDown extends Schema.TaggedError<StoreDown>()("StoreDown", {}) {
	get isRetryable(): true {
		return true;
	}
}

export type Refusal = AuthUnavailable | Conflict | Forbidden | NoteLocked | NoteSyncing | TooManyRequests;

export type Owned<A> = A & { readonly owner: string };

export const notes = collection("notes", Note.fields.id, { owner: Schema.String });

export class NoteStore extends Context.Service<
	NoteStore,
	{
		readonly add: (draft: Owned<Omit<Note, "id" | "pinned" | "version">>) => Effect.Effect<Note, ItemRepeated | StoreDown | TitleTaken>;
		readonly everything: Effect.Effect<readonly Note[], StoreDown>;
		readonly find: (text: string, owner: string) => Effect.Effect<readonly Note[], StoreDown>;
		readonly list: (owner: string) => Effect.Effect<readonly Note[], StoreDown>;
		readonly pin: (id: number, pinned: boolean, owner: string) => Effect.Effect<Note, NotFound | Refusal | StoreDown>;
		readonly read: (id: number, owner: string) => Effect.Effect<Option.Option<Note>, Refusal | StoreDown>;
		readonly remove: (id: number, owner: string) => Effect.Effect<Note, NotFound | StoreDown>;
		readonly restore: (note: Owned<Note>) => Effect.Effect<Note, StoreDown | TitleTaken>;
		// Saves over the version the note names, and refuses when somebody saved a newer one.
		readonly save: (note: Owned<Omit<Note, "items" | "notebook" | "pinned">>) => Effect.Effect<Note, Refusal | StoreDown | TitleTaken>;
	}
>()("@shivaedev/react/test/NoteStore") {}

export type StoreCall = keyof NoteStore["Service"];
