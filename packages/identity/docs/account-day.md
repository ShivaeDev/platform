# A person's day

For an app that groups what people do by day, or shows times in their own zone. Midnight in Berlin is not midnight in New York, and the server's own zone is right for neither.

## Keep their time zone, language and units

Register the ready module with its two tables:

```ts
import { Layer } from "effect";
import { Migrator } from "effect/sql";
import { AccountPreferences } from "@shivaedev/identity/AccountPreferences.ts";
import { AccountClock } from "@shivaedev/identity/server/account-clock/service.ts";
import { accountPreferencesStore } from "@shivaedev/identity/server/account-preferences/store.ts";
import { accountPreferencesMigration } from "@shivaedev/identity/server/accountPreferencesMigration.ts";
import { pastZonesMigration } from "@shivaedev/identity/server/pastZonesMigration.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const preferencesRegistration = {
	migrations: {
		loader: Migrator.fromRecord({ "0007_account_preferences": accountPreferencesMigration, "0008_past_zones": pastZonesMigration }),
	},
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

## When they travel

A new time zone counts for whole days. The day on which somebody changes it stays in the old zone, the next one is in the new zone, and no finished day moves. `set` remembers the old zone by itself, and `AccountClock` picks the right one for each day. The first zone of somebody who had none counts for all their days.

The day of the change ends when the next one starts in the new zone, so it is longer or shorter than the others:

- **To the east, the evening before can move.** Somebody flies from Berlin to Bangkok and changes the zone after landing. There the new day began at midnight, which was 18:00 in Berlin, so what they wrote down in Berlin after 18:00 now belongs to the new day.
- **A wrong choice does no harm.** When somebody changes the zone again before the day is over by the old clock, the zone in between never counts for a day.

`get` also returns `pastZones`, the zones that they left, each with the moment of the change. A page needs them to agree with the server:

```ts
import { DateTime } from "effect";
import { accountDays, zoneOfMoment } from "@shivaedev/identity/accountDays.ts";

const { boundsOfDay, dayOfMoment, zoneOfDay } = accountDays(preferences, 0);
const day = dayOfMoment(note.createdAt);

const clock = new Intl.DateTimeFormat(preferences.locale, { timeStyle: "short", timeZone: zoneOfMoment(preferences, note.createdAt) });
const time = clock.format(DateTime.toDateUtc(note.createdAt));
```

The second argument is the minutes after midnight at which a day starts, the same as `AccountDayStart` below. Take `zoneOfMoment` for the time that you write beside an entry: lunch at 13:00 in Berlin still says 13:00 after the flight. To show somebody the days of another person, such as a coach the days of a client, send that person's `timezone` and `pastZones`. `PastZone` in the same file is the schema of one entry.

## Let them type a date and a time

`clockOfMoment` gives the text for a date and a time input, and `momentOfClock` reads it back. Both use the zone that the person had at that moment, so a form shows the same time as the list beside it, also on a laptop that is set to another zone:

```ts
import { type DateTime, Effect } from "effect";
import { FieldFailure } from "@shivaedev/form/shape.ts";
import { type AccountZones, clockOfMoment, momentOfClock } from "@shivaedev/identity/accountDays.ts";

const initialValues = clockOfMoment(preferences, reminder.at);

function reminderAt(preferences: AccountZones, typed: { readonly date: string; readonly time: string }, shown?: DateTime.Utc) {
	return Effect.fromOption(momentOfClock(preferences, typed, shown)).pipe(
		Effect.mapError(() => new FieldFailure({ message: "Choose a time that the clock shows once on that day.", path: "time" })),
	);
}
```

Read the text in the form's `run`, before the command: the command gets the moment, because the text alone does not say whose clock it means. A single `datetime-local` input holds both parts with a `T` between them.

`momentOfClock` has no answer for an empty input, for the hour that is left out when the clocks go forward, and for the one that comes twice when they go back. When somebody edits a moment, pass it as `shown`. It then stays exactly as it was if they leave the inputs alone, with its seconds.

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
