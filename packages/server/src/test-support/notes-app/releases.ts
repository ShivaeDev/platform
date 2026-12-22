import { Effect } from "effect";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { Migrator, type SqlClient } from "effect/sql";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Note, notes } from "#test/notes-app/tables.ts";

const guides = Effect.gen(function* () {
	const repository = yield* makeRepository(Note, { collection: notes });
	yield* repository.insert({ id: "alice's list/Read the guide", listId: "alice's list", text: "Read the guide" });
});

export interface Release {
	readonly migrations?: { readonly loader: Migrator.Loader<SqlClient.SqlClient | Reactivity.Reactivity> };
}

// Each release of the app writes a note into alice's list while it migrates; the broken one fails right after that.
export const releases = {
	broken: { migrations: { loader: Migrator.fromRecord({ "003_guides": guides, "004_unfinished": Effect.fail(new Error("Not finished")) }) } },
	fixed: { migrations: { loader: Migrator.fromRecord({ "003_guides": guides }) } },
};
