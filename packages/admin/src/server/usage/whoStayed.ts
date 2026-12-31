import { DateTime, Effect, Schema } from "effect";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";

const Stayed = Schema.Struct({ joined: Schema.Int, stayed: Schema.Int, weeks: Schema.Int });

// A person counts for a week only when it is over and the app already counted uses while it ran. Otherwise nobody could tell that they came.
export const whoStayed = Effect.fn("Usage.whoStayed")(function* (signUps: ReadonlyMap<string, DateTime.Utc>) {
	const today = DateTime.formatIsoDateUtc(yield* DateTime.now);
	const people = JSON.stringify([...signUps].map(([id, joined]) => ({ day: DateTime.formatIsoDateUtc(joined), id })));
	return yield* readSql(Stayed)`
		select weeks, count(*)::int as joined, count(*) filter (where exists (
			select from app_usage where ${anyone} and person_id = person.id and kind = 'operation' and day >= start and day < start + 7
		))::int as stayed
		from jsonb_to_recordset(${people}::text::jsonb) as person (id text, day date)
		cross join (values (1), (4), (8)) as later (weeks)
		cross join lateral (select person.day + weeks * 7 as start) as week
		where start >= (select min(day) from app_usage_days) and start + 7 <= ${today}::date
		group by weeks order by weeks`;
});
