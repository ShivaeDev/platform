import { Effect, Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { SessionUser } from "#identity.ts";
import { permissionMiddleware } from "#permissionMiddleware.ts";
import { requirePermission } from "#server/requirePermission.ts";
import { delegatedSubject, Subject } from "#subject.ts";
import { NotYourNotes } from "#test/app/NotYourNotes.ts";
import { KeepBooks, ReadNotes } from "#test/app/roles.ts";

export const HANDLER_RAN = "A guarded handler ran";

function open<const TName extends string>(name: TName) {
	return query(name, { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String });
}

const Notes = contract("notes", {
	queries: [open("read"), open("shred")],
}).middleware(permissionMiddleware(ReadNotes));

const Books = contract("books", { queries: [open("read")] }).middleware(permissionMiddleware(KeepBooks));

const Desk = contract("desk", {
	queries: [open("read")],
	subject: delegatedSubject({
		deny: (owner) => new NotYourNotes({ owner }),
		refusal: NotYourNotes,
		service: "@shivaedev/identity/test/app/DeskRule",
	}),
});

const Vault = contract("vault", { queries: [open("read")] })
	.middleware(permissionMiddleware(ReadNotes))
	.middleware(permissionMiddleware(KeepBooks));

export const Doors = Notes.merge(Books, Desk, Vault);

const opened = Effect.fnUntraced(function* (door: string) {
	const { name } = yield* SessionUser;
	yield* Effect.logInfo(HANDLER_RAN).pipe(Effect.annotateLogs({ door }));
	return `${door} for ${name}`;
});

const subjectId = Effect.map(Subject, ({ id }) => String(id));

export const doorHandlers = {
	books: rpcHandlers(Books.application, { "books.read": () => opened("the books") }),
	desk: rpcHandlers(Desk.application, { "desk.read": () => Effect.andThen(Effect.logInfo("handled"), subjectId) }),
	notes: rpcHandlers(Notes.application, {
		"notes.read": () => opened("the notes"),
		"notes.shred": () => Effect.andThen(requirePermission(KeepBooks), opened("the shredder")),
	}),
	vault: rpcHandlers(Vault.application, { "vault.read": () => opened("the vault") }),
};
