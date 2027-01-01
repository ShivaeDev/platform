import { DateTime, Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

export class Pull extends Model.Class<Pull>("Pull")({ id: Schema.Int, title: Schema.String, updatedAt: Schema.DateTimeUtcFromDate }) {}

export function revision(hour: number, id = 1) {
	return { id, title: `Revision ${hour}`, updatedAt: DateTime.makeUnsafe(`2026-10-25T${String(hour).padStart(2, "0")}:00:00Z`) };
}

export const pulls = sqlStory({
	name: "synced pull requests",
	repositories: Effect.all({ pulls: makeRepository(Pull, { conflictColumns: ["id"], table: "pulls" }) }),
	tables: `create table pulls (id integer primary key check (id > 0), title text not null, "updatedAt" timestamptz not null)`,
	verbs: {},
});

export function storedAt(hour: number, ...ids: readonly number[]) {
	return pulls.trait("rows", `the ${hour}:00 revision of pull request ${ids.join(", ")} is stored`, ({ repositories }) =>
		repositories.pulls.insertMany(ids.map((id) => revision(hour, id))),
	);
}
