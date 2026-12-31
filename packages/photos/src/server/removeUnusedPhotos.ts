import { DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { inUse } from "#server/inUse.ts";

// Removes what nothing points at any more: the photos of a deleted entry at once, and one that never got an entry after a day, because
// somebody may still be writing it. A row that an entry is being pointed at right now is locked, so it is skipped.
export const removeUnusedPhotos = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const dayAgo = DateTime.toDateUtc(DateTime.subtract(yield* DateTime.now, { days: 1 }));
	yield* sql`delete from photos where id in (
		select id from photos where ${anyone} and (kept or created_at < ${dayAgo}) and not (${yield* inUse}) for update skip locked
	)`;
});
