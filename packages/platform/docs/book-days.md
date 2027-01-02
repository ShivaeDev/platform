# Book days

For an app in which people take something for a day or for several: a tool, a room, a holiday. Nobody gets a day that somebody else has, and the page shows before the first press which days are free.

`Days` from `@shivaedev/identity/day.ts` is `{ from, to }`, two `Day`s that are **both included**. It is a schema for payloads, answers and rows. `Days.make({ from, to })` makes one in code, and `countDays(days)` says how many they are.

## Keep them in a table

```ts
import { collection } from "@shivaedev/changes/keys.ts";
import { Days } from "@shivaedev/identity/day.ts";
import { daterange } from "@shivaedev/sql/daterange.ts";
import { owner } from "@shivaedev/sql/owner.ts";

class Loan extends Model.Class<Loan>("Loan")({
	borrowerId: owner(Schema.String),
	days: daterange(Days),
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	toolId: Schema.Number,
}) {}

export const LoansRepository = defineRepository(Loan, { table: collection("loans", Schema.Number) });
```

In the migration, with `userReference` from `@shivaedev/identity/server/better-auth/userReference.ts`, a constraint makes PostgreSQL refuse a day that is taken, also when two people press in the same second:

```ts
yield* sql`create extension if not exists btree_gist`;
yield* sql`create table loans (
	id serial primary key,
	borrower_id text not null references ${sql(userReference.table)} (${sql(userReference.column)}) on delete cascade,
	tool_id integer not null references tools (id) on delete cascade,
	days daterange not null,
	constraint loans_free exclude using gist (tool_id with =, days with &&)
)`;
yield* sql`create index on loans (borrower_id)`;
```

Where only some bookings hold their days, such as those that somebody agreed to, end the constraint with `where (state = 'agreed')` and give the query below the same filter. Bookings that [can be brought back](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/recently-deleted.md) give their days free while they are deleted.

A constraint knows one holder for each day. Where two people may be away at once but not three, count in the command, under [a lock](https://github.com/ShivaeDev/platform/tree/main/packages/sql#save-several-things-together), and let the query answer the days that are full.

Something that is taken for one day at a time has `day: Day` in the model, and `day date not null` with `constraint evenings_free unique (room_id, day)` in the migration.

## Tell the page which days are taken

```ts
import { query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AccountClock } from "@shivaedev/identity/server/account-clock/service.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";

export const Taken = query("taken", {
	payload: { toolId: Schema.Number },
	*run({ toolId }) {
		const today = yield* (yield* AccountClock).today((yield* SessionUser).id);
		const loans = yield* (yield* LoansRepository).findMany({ where: { borrowerId: anyone, toolId } });
		return { taken: loans.map(({ days }) => days), today };
	},
});
```

`taken` holds `Days`, or a `Day` each. `today` is [the person's own day](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md), which needs the module that keeps their time zone. A tool that should be back and is not is taken until today: `Days.make({ from: loan.days.from, to: today })`.

## Save them

```ts
import { Conflict } from "@shivaedev/errors/taxonomy.ts";
import { mapSqlError } from "@shivaedev/sql/mapSqlError.ts";
import { transact } from "@shivaedev/sql/transact.ts";

const LoanDays = Days.check(Schema.makeFilter((days) => countDays(days) <= 14 || "A tool is lent for at most two weeks"));
const onSqlError = mapSqlError({
	constraints: { loans_free: () => new Conflict({ field: "days", message: "One of those days is taken already" }) },
});

export const Reserve = command("reserve", {
	payload: { days: LoanDays, toolId: Schema.Number },
	*run({ days, toolId }) {
		const { id: borrowerId } = yield* SessionUser;
		yield* (yield* LoansRepository).insertVoid({ borrowerId, days, toolId }).pipe(transact({ onSqlError }));
	},
});
```

The words stand at the calendar. The command that changes a booking takes the same `onSqlError`.

**Limit the length,** or somebody takes the drill for ten years. The limit belongs in the payload and not in the model, where it would make older rows unreadable. **Keep `transact`, also around one write:** two people who press at once can block each other, and it lets the second try again. The calendar offers no day that is over, and a command that must refuse one asks `AccountClock` as the query does. Who may use the tool at all is checked in the query and in the command, as [for everything that a group shares](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/share-with-a-group.md).

## Ask for them

```ts
import type { TakenDays } from "@shivaedev/identity/day.ts";

const Reserve = form(api.tools.reserve, (loan, { save }, { taken }: { readonly taken: TakenDays }) => [
	loan.days("When do you need it?", taken),
	save("Reserve"),
]);

Reserve(h, { says: "Reserved", taken, toolId });
```

The first press picks one day, the second makes it longer, and the next one starts again. No span goes across a day that is taken, and no day that is over can be picked.

- **More words:** `loan.days("When do you need it?", { ...taken, hint: "At most two weeks" })`.
- **Somebody changes their booking:** give the same `taken`, with their own booking in it. The form knows the days that the page gave it and leaves them open. A booking that has begun keeps its first day.
- **Nobody can take a day,** such as in a diary of trips: give only `{ today }`. Every day is open then, also one that is over. `{ taken: [], today }` closes those that are over. A span whose last day may stay open is two fields, `from: Day` and `to: Schema.NullOr(Day)`, each with the phone's own picker.
- **One day:** `booking.day("Which evening?", taken)` draws the same calendar. Without `taken` it is the phone's own picker.
- **No day yet:** a field that is `Schema.NullOr(Days)` gets a button "No day".
- **Nights:** a guest who leaves on Friday and one who comes on Friday do not meet. Keep the first and the last night, call the field `nights`, and say below it what that means. `stay.nights.value` is what they picked, so the day on which they leave is `addDays(stay.nights.value.to, 1)`.

## Show them

`Datestamp(h, loan.days)` from `@shivaedev/kit/Datestamp.ts` writes "Jan 12 – 15, 2027" in the reader's language, also as the `value` of a `ListItem`. In a mail, `formatDays(days, { dateStyle: "medium", locale })` from `@shivaedev/identity/day.ts` does.

For a page that shows the bookings of some days, `DaysPicker` is the calendar without a form, and `value: null` is none:

```ts
DaysPicker(h, "Days to show", { onPick: (shown) => set({ shown }), today, value: shown });
```

Two spans share a day when `a.from <= b.to && b.from <= a.to`. In SQL it is `where days && daterange(${from}, ${to}, '[]')`, in which `'[]'` says that both days count.
