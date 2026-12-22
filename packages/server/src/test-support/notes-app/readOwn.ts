import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { Ledger } from "#test/notes-app/Ledger.ts";

export const readOwn = Effect.fnUntraced(function* ({ owner }: { readonly owner: string }) {
	(yield* Ledger).push(`${owner}'s notes were read`);
	const sql = yield* SqlClient.SqlClient;
	const rows = yield* sql<{ text: string }>`select n.text from notes n join lists l on n."listId" = l.id where l.owner = ${owner} order by n.id`;
	return rows.length === 0 ? "nothing yet" : rows.map(({ text }) => text).join(", ");
}, Effect.orDie);
