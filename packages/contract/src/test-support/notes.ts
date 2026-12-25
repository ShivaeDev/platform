import { Context, Effect, Schema } from "effect";
import { RpcMiddleware } from "effect/rpc";
import { collection } from "@shivaedev/changes/keys.ts";
import { contract } from "#contract.ts";
import { command, query } from "#operation.ts";
import { fieldRejection } from "#rejection.ts";

export class Note extends Schema.Class<Note>("Note")({ body: Schema.String, id: Schema.Number, title: Schema.String }) {}
export const Draft = Schema.Struct({ body: Schema.String, title: Schema.String });
export class NoteMissing extends Schema.TaggedError<NoteMissing>()("NoteMissing", { id: Schema.Number }) {}
export class InvalidTitle extends Schema.TaggedError<InvalidTitle>()("InvalidTitle", fieldRejection(Draft, ["title"])) {}
export class InvalidDraft extends Schema.TaggedError<InvalidDraft>()("InvalidDraft", fieldRejection(Draft)) {}
export class Denied extends Schema.TaggedError<Denied>()("Denied", {}) {}
export class Session extends Context.Service<Session, { readonly user: string }>()("@shivaedev/contract/test/Session") {}
export class Guard extends RpcMiddleware.Service<Guard, { provides: Session }>()("@shivaedev/contract/test/Guard", { error: Denied }) {}

export const notes = collection("notes", Note.fields.id);

export const Get = query("get", {
	payload: { id: Schema.Number },
	readPolicy: () => Effect.succeed(true),
	reads: ({ id }) => [notes.item(id)],
	rejections: { NoteMissing },
	success: Note,
});
export const List = query("list", { readPolicy: () => Effect.succeed(true), reads: () => [notes.list], success: Schema.Array(Note) });
export const Rename = command("rename", {
	invalidates: ({ id }) => [notes.item(id)],
	payload: { id: Schema.Number, title: Schema.String },
	rejections: { InvalidTitle, NoteMissing },
	success: Note,
});
export const Create = command("create", {
	invalidates: (_draft, note) => [notes.item(note.id)],
	payload: Draft,
	rejections: { InvalidDraft },
	success: Note,
});

export const Notes = contract("notes", { commands: [Rename, Create], queries: [Get, List] }).middleware(Guard);
