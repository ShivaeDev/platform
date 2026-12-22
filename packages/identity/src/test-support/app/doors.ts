import { Effect, Schema, Stream } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { contract } from "@shivaedev/contract/contract.ts";
import { query, stream } from "@shivaedev/contract/operation.ts";
import { Forbidden, isForbidden } from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { SessionUser } from "#identity.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { permissionRoute } from "#server/adapters/permissionRoute.ts";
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
	streams: [stream("follow", { reads: () => [], success: Schema.String })],
}).middleware(NotesPermission);

const Books = contract("books", { queries: [open("read")] }).middleware(BooksPermission);

const Archive = contract("archive", {
	queries: [query("read", { payload: { owner: Schema.String }, readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String })],
}).middleware(AuthenticatedUser);

const Desk = contract("desk", {
	queries: [open("read")],
	streams: [stream("follow", { reads: () => [], success: Schema.String })],
	subject: accountSubject({ deny: (owner) => new NotYourNotes({ owner }), permission: ReadNotes, refusal: NotYourNotes }),
});

export const Doors = Notes.merge(Books, Archive, Desk);

const opened = Effect.fnUntraced(function* (door: string) {
	const { name } = yield* SessionUser;
	yield* Effect.logInfo(HANDLER_RAN).pipe(Effect.annotateLogs({ door }));
	return `${door} for ${name}`;
});

const subjectId = Effect.map(Subject, ({ id }) => String(id));

export const doorHandlers = {
	archive: rpcHandlers(Archive.application, { "archive.read": ({ owner }) => Effect.as(requireAccess(ReadNotes, owner), owner) }),
	books: rpcHandlers(Books.application, { "books.read": () => opened("the books") }),
	desk: rpcHandlers(Desk.application, {
		"desk.follow": () => Stream.concat(Stream.fromEffect(subjectId), Stream.never),
		"desk.read": () => subjectId,
	}),
	notes: rpcHandlers(Notes.application, {
		"notes.follow": () => Stream.concat(Stream.succeed("following"), Stream.never),
		"notes.read": () => opened("the notes"),
		"notes.shred": () => Effect.andThen(requirePermission(KeepBooks), opened("the shredder")),
	}),
};

const page = Effect.gen(function* () {
	const { method } = yield* HttpServerRequest.HttpServerRequest;
	const body = yield* opened(`the notes page by ${method}`);
	return HttpServerResponse.text(body, { status: method === "POST" ? HttpStatus.fromLiteral("Created") : HttpStatus.fromLiteral("OK") });
});

const locked = permissionRoute(ReadNotes)(Effect.fail(new Forbidden({ message: "This note is locked" }))).pipe(
	Effect.catchIf(isForbidden, ({ message }) =>
		Effect.succeed(HttpServerResponse.text(message, { status: HttpStatus.fromLiteral("UnprocessableEntity") })),
	),
);

export const doorRoutes = HttpRouter.use((router) =>
	Effect.all([
		router.add("GET", "/notes", permissionRoute(ReadNotes)(page)),
		router.add("POST", "/notes", permissionRoute(ReadNotes)(page)),
		router.add("GET", "/notes/locked", locked),
		router.add("GET", "/front", permissionRoute(ReadNotes, KeepBooks)(Effect.map(opened("the front page"), HttpServerResponse.text))),
	]),
);
