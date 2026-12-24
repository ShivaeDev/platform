import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { inUse } from "#server/inUse.ts";

const Found = Schema.Struct({ id: Schema.String, used: Schema.Boolean });

// Without the owner, somebody who once saw a photo could put it into an entry of their own and go on seeing it.
export const keepPhotos = Effect.fn("Photos.keepPhotos")(function* (ownerId: string, ids: readonly string[]) {
	const wanted = [...new Set(ids)];
	if (wanted.length === 0) {
		return;
	}
	const sql = yield* SqlClient.SqlClient;
	const found = yield* readSql(Found)`update photos set kept = true where ${sql.in("id", wanted)} and owner_id = ${ownerId}
		returning id, (${yield* inUse}) as used`;
	if (found.some(({ used }) => !used)) {
		return yield* Effect.die(
			new Error(
				"No row points at a photo that was to be kept, so it would be deleted. Save the row before you call keepPhotos, and give its column a foreign key: references photos (id).",
			),
		);
	}
	if (found.length < wanted.length) {
		return yield* new NotFound({ message: "A photo is no longer there. Add it again." });
	}
});
