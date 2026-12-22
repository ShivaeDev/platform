import { Effect, Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { SessionUser } from "#identity.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { requireAccess } from "#server/requireAccess.ts";
import { requirePermission } from "#server/requirePermission.ts";
import { accountSubject, Subject } from "#subject.ts";
import { BooksPermission, KeepBooks, NotesPermission, ReadNotes } from "#test/app/roles.ts";

export const HANDLER_RAN = "A guarded handler ran";

class NotYourNotes extends Schema.TaggedError<NotYourNotes>()("NotYourNotes", { owner: Schema.String }) {}

function open<const TName extends string>(name: TName) {
	return query(name, { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String });
}

const Notes = contract("notes", {
	queries: [open("read"), open("shred")],
}).middleware(NotesPermission);

const Books = contract("books", { queries: [open("read")] }).middleware(BooksPermission);

const Archive = contract("archive", {
	queries: [query("read", { payload: { owner: Schema.String }, readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String })],
}).middleware(AuthenticatedUser);

const Desk = contract("desk", {
	queries: [open("read")],
	subject: accountSubject({ deny: (owner) => new NotYourNotes({ owner }), permission: ReadNotes, refusal: NotYourNotes }),
});

const Vault = contract("vault", { queries: [open("read")] })
	.middleware(NotesPermission)
	.middleware(BooksPermission);

export const Doors = Notes.merge(Books, Archive, Desk, Vault);

const opened = Effect.fnUntraced(function* (door: string) {
	const { name } = yield* SessionUser;
	yield* Effect.logInfo(HANDLER_RAN).pipe(Effect.annotateLogs({ door }));
	return `${door} for ${name}`;
});

const subjectId = Effect.map(Subject, ({ id }) => String(id));

export const doorHandlers = {
	archive: rpcHandlers(Archive.application, { "archive.read": ({ owner }) => Effect.as(requireAccess(ReadNotes, owner), owner) }),
	books: rpcHandlers(Books.application, { "books.read": () => opened("the books") }),
	desk: rpcHandlers(Desk.application, { "desk.read": () => subjectId }),
	notes: rpcHandlers(Notes.application, {
		"notes.read": () => opened("the notes"),
		"notes.shred": () => Effect.andThen(requirePermission(KeepBooks), opened("the shredder")),
	}),
	vault: rpcHandlers(Vault.application, { "vault.read": () => opened("the vault") }),
};
