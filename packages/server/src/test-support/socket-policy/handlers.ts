import { Effect, Layer } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/session.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Api, List, lists, Note, notes } from "#test/socket-policy/feature.ts";
import { roleView } from "#test/socket-policy/role/service.ts";

export const migrations = {
	loader: Migrator.fromRecord({
		"001_notes": SqlClient.SqlClient.use((sql) =>
			Effect.gen(function* () {
				yield* sql`create table socket_lists (id integer primary key, owner text not null)`;
				yield* sql`create table socket_notes (id integer primary key, "listId" integer not null references socket_lists, title text not null)`;
			}),
		),
	}),
};
export const handlers = Layer.unwrap(
	Effect.gen(function* () {
		const listRepository = yield* makeRepository(List, { collection: lists });
		const noteRepository = yield* makeRepository(Note, {
			collection: notes,
			conflictColumns: ["id"],
		});
		return Api.application.toLayer({
			"socketNotes.all": () =>
				noteRepository.findMany({ orderBy: { direction: "asc", field: "id" } }).pipe(
					Effect.map((rows) => rows.map(({ title }) => title)),
					Effect.orDie,
				),
			"socketNotes.createList": (input) => listRepository.insert(input).pipe(Effect.asVoid, Effect.orDie),
			"socketNotes.role": () =>
				Effect.gen(function* () {
					return { ...(yield* roleView.use((view) => view.read())), callerRole: (yield* SessionUser).role ?? "member" };
				}),
			"socketNotes.save": (input) => noteRepository.upsert(input, { updateColumns: ["listId", "title"] }).pipe(Effect.asVoid, Effect.orDie),
			"socketNotes.timeline": ({ owner }) =>
				Effect.gen(function* () {
					const sql = yield* SqlClient.SqlClient;
					const owned = yield* sql<{ id: number }>`select id from socket_lists where owner = ${owner}`;
					yield* recordRead(owned.map(({ id }) => notes.bucket.listId(id)));
					const rows = yield* sql<{
						title: string;
					}>`select n.title from socket_notes n join socket_lists l on n."listId" = l.id where l.owner = ${owner} order by n.id`;
					return rows.map(({ title }) => title);
				}).pipe(Effect.orDie),
		});
	}),
).pipe(Layer.provideMerge(authenticatedUserLayer()));
