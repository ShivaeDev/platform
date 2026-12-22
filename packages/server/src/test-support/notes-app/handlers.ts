import { Deferred, Effect, Layer, Ref, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import { Identity, SessionUser } from "@shivaedev/identity/identity.ts";
import { Subject } from "@shivaedev/identity/subject.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { Accounts, Notes, Theme, Unguarded, Visits } from "#test/notes-app/contracts.ts";
import { Ledger } from "#test/notes-app/Ledger.ts";
import { readOwn } from "#test/notes-app/readOwn.ts";
import { List, lists, Note, notes } from "#test/notes-app/tables.ts";
import { visitService } from "#test/notes-app/visit/service.ts";

const theme = rpcHandlers(Theme.application, {
	"theme.current": () =>
		Effect.gen(function* () {
			const { id } = yield* Identity;
			const sql = yield* SqlClient.SqlClient;
			const [row] = yield* sql<{ theme: string }>`select theme from themes where owner = ${id}`;
			return `${id}'s theme is ${row?.theme ?? "not chosen"}`;
		}),
	"theme.save": ({ theme: chosen }) =>
		Effect.gen(function* () {
			const { id } = yield* Identity;
			(yield* Ledger).push(`${id} saved a theme`);
			const sql = yield* SqlClient.SqlClient;
			yield* sql`insert into themes (owner, theme) values (${id}, ${chosen}) on conflict (owner) do update set theme = excluded.theme`.pipe(
				transact(),
			);
		}).pipe(Effect.orDie),
});

const ownLists = Effect.fnUntraced(function* (payload: { readonly owner: string }) {
	const sql = yield* SqlClient.SqlClient;
	const owned = yield* sql<{ id: string }>`select id from lists where owner = ${payload.owner}`;
	yield* recordRead(owned.map(({ id }) => notes.bucket.listId(id)));
	return yield* readOwn(payload);
}, Effect.orDie);

const written = Layer.unwrap(
	Effect.gen(function* () {
		const listRepository = yield* makeRepository(List, { collection: lists, conflictColumns: ["id"] });
		const noteRepository = yield* makeRepository(Note, { collection: notes });
		return rpcHandlers(Notes.application, {
			"notes.all": () =>
				Effect.gen(function* () {
					const rows = yield* noteRepository.findMany({ orderBy: { direction: "asc", field: "id" } });
					const visit = yield* visitService.use((current) => current.read());
					return `${visit.role} ${(yield* SessionUser).role ?? ""}: ${rows.map(({ text }) => text).join(", ")}`;
				}).pipe(Effect.orDie),
			"notes.download": () =>
				Stream.unwrap(
					Effect.map(
						Effect.all([Identity, SqlClient.SqlClient]),
						([{ id }, sql]) =>
							sql<{ text: string }>`select n.text from notes n join lists l on n."listId" = l.id where l.owner = ${id} order by n.id`.stream,
					),
				).pipe(Stream.map(({ text }) => text)),
			"notes.own": ownLists,
			"notes.write": ({ list, text }) =>
				Effect.gen(function* () {
					const { id } = yield* Identity;
					(yield* Ledger).push(`${id} wrote a note`);
					yield* listRepository.insertOrIgnore({ id: list, owner: id });
					yield* noteRepository.insert({ id: `${list}/${text}`, listId: list, text });
				}).pipe(Effect.asVoid, Effect.orDie),
		});
	}),
);

// Both people of a shared visit are inside the handler before either of them answers.
export const visits = Layer.unwrap(
	Effect.gen(function* () {
		const inside = yield* Ref.make(0);
		const both = yield* Deferred.make<void>();
		return Visits.application.toLayer({
			"visits.read": ({ together }) =>
				Effect.gen(function* () {
					if (together) {
						yield* (yield* Ref.updateAndGet(inside, (count) => count + 1)) === 2 ? Deferred.succeed(both, undefined) : Deferred.await(both);
					}
					const { visitor } = yield* visitService.use((visit) => visit.read());
					return `${(yield* SessionUser).name} visits ${(yield* Subject).id} as ${visitor}`;
				}),
		});
	}),
);

const accounts = Accounts.application.toLayer({
	"accounts.rename": ({ title }) =>
		Effect.gen(function* () {
			const { id } = yield* Subject;
			const sql = yield* SqlClient.SqlClient;
			yield* sql`insert into titles (account, title) values (${id}, ${title}) on conflict (account) do update set title = excluded.title`.pipe(
				transact(),
			);
		}).pipe(Effect.orDie),
	"accounts.title": () =>
		Effect.gen(function* () {
			const { id } = yield* Subject;
			const sql = yield* SqlClient.SqlClient;
			const [row] = yield* sql<{ title: string }>`select title from titles where account = ${id}`;
			return `${id}'s title is ${row?.title ?? "not chosen"}`;
		}).pipe(Effect.orDie),
});

const unguarded = Unguarded.application.toLayer({
	"unguarded.everything": () =>
		Effect.gen(function* () {
			(yield* Ledger).push("every note was read");
			return "every note";
		}),
});

export const handlers = Layer.mergeAll(theme, written, visits, accounts, unguarded);
