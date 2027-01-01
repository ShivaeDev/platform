import * as PgTypes from "@effect/sql-pg/PgTypes";
import { type Brand, DateTime, Option, Schema } from "effect";
import { jsonStorage } from "#jsonStorage.ts";

const Ends = Schema.Struct({ from: Schema.String, to: Schema.String });
const isStored = Schema.is(Schema.Struct({ lower: Schema.String, upper: Schema.String }));

// PostgreSQL keeps the day after the last one, and `Days` the last day itself. "infinity" is no day, so it stays and the schema refuses the row.
function moved(day: string, days: number) {
	return Option.match(DateTime.make(day), { onNone: () => day, onSome: (date) => DateTime.formatIsoDateUtc(DateTime.add(date, { days })) });
}

function daysOf(stored: unknown) {
	return isStored(stored) ? { from: stored.lower, to: moved(stored.upper, -1) } : stored;
}

function rangeOf(days: unknown) {
	const { from, to } = Schema.decodeUnknownSync(Ends)(days);
	return PgTypes.daterange({ empty: false, lower: from, lowerInclusive: true, upper: moved(to, 1), upperInclusive: false });
}

// `Days` of `@shivaedev/identity`, known by its brand. Two days without it may stand in the wrong order, which only PostgreSQL would tell.
type IsDays<TDays> = TDays extends { readonly Encoded: typeof Ends.Type; readonly Type: Brand.Brand<"@shivaedev/identity/Days"> } ? true : false;
type OnlyDays = "Write daterange(Days), with Days from @shivaedev/identity/day.ts, and Schema.NullOr(daterange(Days)) where there may be none";

export function daterange<TDays extends Schema.Top>(days: IsDays<TDays> extends true ? TDays : OnlyDays): ReturnType<typeof jsonStorage<TDays>>;
export function daterange(days: Schema.Top | string) {
	return jsonStorage(typeof days === "string" ? Schema.Never : days, rangeOf, daysOf);
}
