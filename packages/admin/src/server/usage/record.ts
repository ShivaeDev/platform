import { Array as Arr, DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import type { UsageKind } from "#usage/Kind.ts";
import { usageKeys } from "#usage/keys.ts";

export interface Use {
	readonly amount: number;
	readonly at: DateTime.Utc;
	readonly kind: typeof UsageKind.Type;
	readonly name: string;
	readonly personId: string;
}

type Row = Omit<Use, "at"> & {
	readonly day: string;
	readonly lastAt: Date;
};

function rowsOf(uses: readonly Use[]): Row[] {
	const rows = new Map<string, Row>();
	for (const { at, ...use } of uses) {
		const day = DateTime.formatIsoDateUtc(at);
		const key = JSON.stringify([day, use.personId, use.kind, use.name]);
		rows.set(key, { ...use, amount: use.amount + (rows.get(key)?.amount ?? 0), day, lastAt: DateTime.toDateUtc(at) });
	}
	return [...rows.values()];
}

export const recordUsage = Effect.fn("Usage.recordUsage")(function* (uses: readonly Use[]) {
	const sql = yield* SqlClient.SqlClient;
	const holders = yield* (yield* UserDirectory).accountHolders(new Set(uses.map(({ personId }) => personId)));
	// Guests and people who just deleted their account are nobody here: what the app counted itself stays, without a person behind it, as a phone does.
	const rows = rowsOf(
		uses.flatMap((use) => {
			if (holders.has(use.personId)) {
				return [use];
			}
			return use.kind === "operation" ? [] : [{ ...use, personId: "" }];
		}),
	);
	if (!Arr.isArrayNonEmpty(rows)) {
		return;
	}
	const days = Arr.dedupe(Arr.map(rows, ({ day }) => day));
	yield* sql`insert into app_usage ${sql.insert(rows)} on conflict (day, person_id, kind, name) do update
		set amount = app_usage.amount + excluded.amount, last_at = greatest(app_usage.last_at, excluded.last_at)`;
	yield* sql`delete from app_usage where ${anyone} and day <= ${days[0]}::date - 90`;
	// The operation without a name is the whole day. People who leave later stay in the day's numbers, so these never shrink.
	yield* sql`insert into app_usage_days (day, kind, name, amount, people)
		select day, kind, coalesce(name, ''), sum(amount), count(distinct nullif(person_id, '')) from app_usage where ${anyone} and ${sql.in("day", days)}
		group by grouping sets ((day, kind, name), (day, kind)) having name is not null or kind = 'operation'
		on conflict (day, kind, name) do update
		set amount = greatest(app_usage_days.amount, excluded.amount), people = greatest(app_usage_days.people, excluded.people)`;
	yield* invalidateOnCommit([usageKeys.list]);
}, transact());
