import { Array, DateTime, Effect, Option, Order, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { AppOperations } from "#server/AppOperations.ts";
import { whoStayed } from "#server/usage/whoStayed.ts";
import { type Overview, type PersonActivity, PersonSummary } from "#usage/schemas.ts";

const SHOWN = 8;
const HEAVY_USERS = 5;

const Amount = Schema.Struct({ amount: Schema.Finite, name: Schema.String });
const Person = Schema.Struct({ amount: Schema.Finite, name: Schema.String, personId: Schema.String });
const byAmount = Order.mapInput(Order.Number, ({ amount }: { readonly amount: number }) => amount);

// The last 30 days with today, each one present, so a chart has a place for a day on which nobody came.
const lastDays = Effect.map(DateTime.now, (now) =>
	Array.makeBy(30, (index) => DateTime.formatIsoDateUtc(DateTime.subtract(now, { days: 29 - index }))),
);

function eachDay(days: readonly string[], rows: readonly { readonly day: string; readonly value: number }[]) {
	const values = new Map(rows.map(({ day, value }) => [day, value]));
	return days.map((day) => ({ day, value: values.get(day) ?? 0 }));
}

const DayValue = Schema.Struct({ day: Schema.String, value: Schema.Finite });

const operationsUsed = Effect.fnUntraced(function* (since: string) {
	const rows = yield* readSql(Amount)`select name, sum(amount) as amount from app_usage_days
		where kind = 'operation' and name <> '' and day >= ${since} group by name`;
	const amounts = new Map(rows.map(({ amount, name }) => [name, amount]));
	const served = (yield* AppOperations).map((name) => ({ amount: amounts.get(name) ?? 0, name }));
	const [mostUsed, rest] = Array.splitAt(Array.sort(served, Order.flip(byAmount)), SHOWN);
	return { leastUsed: Array.take(Array.reverse(rest), SHOWN), mostUsed: mostUsed.filter(({ amount }) => amount > 0) };
});

const heavyUsers = Effect.fnUntraced(function* (since: string) {
	const rows = yield* readSql(Person)`select name, person_id as "personId", amount from (
		select *, row_number() over (partition by name order by amount desc, person_id) as place from (
			select case kind when 'operation' then '' else name end as name, person_id, sum(amount) as amount
			from app_usage where ${anyone} and day >= ${since} and person_id <> '' group by 1, 2
		) as sums
	) as places where place <= ${HEAVY_USERS} order by place`;
	const names = yield* (yield* UserDirectory).names(new Set(rows.map(({ personId }) => personId)));
	return (number: string) =>
		rows.filter(({ name }) => name === number).map(({ amount, personId }) => ({ amount, id: personId, name: names.get(personId) ?? personId }));
});

export const readOverview = Effect.fn("Usage.readOverview")(function* () {
	const now = yield* DateTime.now;
	const days = yield* lastDays;
	const [since, weekAgo, today] = [days[0] ?? "", days[23] ?? "", days[29] ?? ""];
	const directory = yield* UserDirectory;
	const [people] = yield* readSql(Schema.Struct({ month: Schema.Int, today: Schema.Int, week: Schema.Int }))`
		select count(distinct person_id) filter (where day = ${today})::int as today,
			count(distinct person_id) filter (where day >= ${weekAgo})::int as week, count(distinct person_id)::int as month
		from app_usage where ${anyone} and day >= ${since} and person_id <> ''`;
	const visitors = yield* readSql(DayValue)`select day::text as day, people as value from app_usage_days
		where kind = 'operation' and name = '' and day >= ${since}`;
	const numbers = yield* readSql(Amount)`select name, sum(amount) as amount from app_usage_days
		where kind = 'number' and day >= ${since} group by name order by name`;
	const phones = yield* readSql(Amount)`select name, sum(amount) as amount from app_usage_days
		where kind = 'phone' and day >= ${weekAgo} group by name order by amount desc, name limit ${SHOWN}`;
	const heaviest = yield* heavyUsers(since);
	const signUps = yield* directory.signUpsSince(DateTime.subtract(now, { days: 90 }));
	function joinedSince(time: DateTime.Utc) {
		return [...signUps.values()].filter(DateTime.isGreaterThanOrEqualTo(time)).length;
	}
	const overview: Overview = {
		...(yield* operationsUsed(since)),
		days: eachDay(days, visitors),
		numbers: numbers.map((number) => ({ ...number, people: heaviest(number.name) })),
		people: people ?? { month: 0, today: 0, week: 0 },
		phones,
		signUps: {
			month: joinedSince(DateTime.subtract(now, { days: 30 })),
			week: joinedSince(DateTime.subtract(now, { days: 7 })),
		},
		stayed: yield* whoStayed(signUps),
		users: heaviest(""),
	};
	return overview;
});

export const readSummaries = Effect.fn("Usage.readSummaries")(function* (personIds: readonly string[]) {
	const sql = yield* SqlClient.SqlClient;
	const [since = ""] = yield* lastDays;
	const rows = yield* readSql(Schema.Struct({ ...PersonSummary.fields, personId: Schema.String }))`
		select person_id as "personId", max(last_at) as "lastActiveAt",
			count(distinct day) filter (where day >= ${since})::int as "activeDays", coalesce(sum(amount) filter (where day >= ${since}), 0) as uses
		from app_usage where kind = 'operation' and ${sql.in("person_id", personIds)} group by person_id`;
	return new Map(rows.map(({ personId, ...summary }) => [personId, summary]));
});

export const readActivity = Effect.fn("Usage.readActivity")(function* (personId: string) {
	const days = yield* lastDays;
	const [since = ""] = days;
	const summary = (yield* readSummaries([personId])).get(personId);
	const used = yield* readSql(DayValue)`select day::text as day, sum(amount) as value from app_usage
		where kind = 'operation' and person_id = ${personId} and day >= ${since} group by day`;
	const amounts = yield* readSql(Schema.Struct({ ...Amount.fields, kind: Schema.String }))`select kind, name, sum(amount) as amount from app_usage
		where person_id = ${personId} and day >= ${since} group by kind, name order by amount desc, name`;
	const activity: PersonActivity = {
		activeDays: summary?.activeDays ?? 0,
		days: eachDay(days, used),
		lastActiveAt: Option.map(Option.fromUndefinedOr(summary), ({ lastActiveAt }) => lastActiveAt),
		numbers: amounts.filter(({ kind }) => kind === "number"),
		operations: amounts.filter(({ kind }) => kind === "operation"),
		uses: summary?.uses ?? 0,
	};
	return activity;
});
