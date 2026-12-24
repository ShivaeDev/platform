# A person's day

For an app that groups what people do by day, or shows times in their own zone. Midnight in Berlin is not midnight in New York, and the server's own zone is right for neither.

## Keep their time zone, language and units

Register the ready module with its table:

```ts
import { Layer } from "effect";
import { Migrator } from "effect/sql";
import { AccountPreferences } from "@shivaedev/identity/AccountPreferences.ts";
import { AccountClock } from "@shivaedev/identity/server/account-clock/service.ts";
import { accountPreferencesStore } from "@shivaedev/identity/server/account-preferences/store.ts";
import { accountPreferencesMigration } from "@shivaedev/identity/server/accountPreferencesMigration.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const preferencesRegistration = {
	migrations: { loader: Migrator.fromRecord({ "0007_account_preferences": accountPreferencesMigration }) },
	module: AccountPreferences,
	services: AccountClock.layer.pipe(Layer.provideMerge(accountPreferencesStore)),
} satisfies AppModule;
```

To take the time zone and the language from the browser or phone at the first sign-in, turn it on in both places:

```ts
const mounted = yield* betterAuthMount(AppAuth, { accountPreferences: true });
```

```ts
import { preferencesPlugin } from "@shivaedev/identity/client/preferencesPlugin.ts";
import { makeAuth } from "@shivaedev/react/client/adapters/makeAuth.ts";

const auth = makeAuth({ plugins: [preferencesPlugin()] });
```

What a person has chosen later stays: a sign-in from a hotel does not move their days. A settings page reads and changes the three values with `get` and `set` of the contract in `@shivaedev/identity/generated/AccountPreferences.ts`. Somebody without any has `UTC`, `en` and `metric`.

## Ask which day it is for them

```ts
import { AccountClock } from "@shivaedev/identity/server/account-clock/service.ts";

const clock = yield* AccountClock;
const today = yield* clock.logicalDay(personId);
const { start, end } = yield* clock.dayRange(personId, today);
```

`today` is a date such as `2026-03-14`. A row belongs to it when its time is at or after `start` and before `end`. The clock answers for any person, so a job can use it too.

For an app in which a day ends when people go to bed, say how many minutes after midnight it starts. Here it is 4 in the morning:

```ts
import { AccountDayStart } from "@shivaedev/identity/server/account-clock/settings.ts";

const services = AccountClock.layer.pipe(Layer.provide(Layer.succeed(AccountDayStart, 240)), Layer.provideMerge(accountPreferencesStore));
```

## Count per day

`days` gives a query one row for each day, also for days on which nothing happened:

```ts
import { readSql } from "@shivaedev/sql/readSql.ts";

const PerDay = Schema.Struct({ day: Schema.String, notes: Schema.Number });

const window = yield* clock.days(personId, { from: "2026-03-01", to: "2026-03-14" });
const days = yield* window.table("days");

const notesPerDay = yield* readSql(PerDay)`
	select days.day::text as day, count(notes.id)::int as notes
	from ${days}
	left join notes on notes.user_id = ${personId} and notes.created_at >= days.starts_at and notes.created_at < days.ends_at
	group by days.day order by days.day`;
```

Both dates are included, and a window has at most 366 days. A day on which the clocks change is 23 or 25 hours long, and the rows still fall on the right one.
