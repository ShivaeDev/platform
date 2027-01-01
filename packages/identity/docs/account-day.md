# A person's day

For an app that groups what people do by day, or shows times in their own zone. Midnight in Berlin is not midnight in New York, and the server's own zone is right for neither.

## Keep their time zone, language and units

Register the ready module. It brings its two tables:

```ts
// src/server/preferencesRegistration.ts, which your app finds by itself
import { accountPreferences } from "@shivaedev/identity/server/accountPreferences.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const preferencesRegistration = accountPreferences() satisfies AppModule;
```

To take the time zone and the language from the browser or phone, at the first sign-in or the next time a page opens, turn it on in both places:

```ts
const mounted = yield* betterAuthMount(AppAuth, { accountPreferences: true });
```

```ts
import { preferencesPlugin } from "@shivaedev/identity/client/preferencesPlugin.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";

const auth = makeAuth({ plugins: [preferencesPlugin()] });
```

What a person has already stays: a sign-in from a hotel does not move their days. A settings page reads and changes the three values with `get` and `set` of the contract in `@shivaedev/identity/generated/AccountPreferences.ts`. Somebody without any has `UTC`, `en` and `metric`.

## When they travel

A new time zone counts for whole days, and no finished day moves. The day on which somebody changes it stays in the old zone, and the next one is in the new zone. That next day may have begun already: on a Wednesday evening at six in Berlin, it is Thursday in Auckland, and the change makes today Thursday at once. Beside the setting you can write: "Today stays as it is, unless the next day has already begun there." `set` remembers the old zone by itself, and `AccountClock` picks the right one for each day. The first zone of somebody who had none counts for all their days.

The day of the change ends when the next one starts in the new zone, so it is longer or shorter than the others:

- **To the east, the evening before can move.** Somebody flies from Berlin to Bangkok and changes the zone after landing. There the new day began at midnight, which was 18:00 in Berlin in winter, so what they wrote down in Berlin after 18:00 now belongs to the new day.
- **A wrong choice does no harm.** When somebody changes the zone again before the day is over by the old clock, the zone in between never counts for a day.

`get` also returns `pastZones`, the zones that they left, each with the moment of the change, and `dayStart`. A page needs them to agree with the server about an entry of any age:

```ts
import { DateTime } from "effect";
import { accountDays, zoneOfMoment } from "@shivaedev/identity/accountDays.ts";

const { dayOfMoment } = accountDays(preferences);
const day = dayOfMoment(note.createdAt);

const clock = new Intl.DateTimeFormat(preferences.locale, { timeStyle: "short", timeZone: zoneOfMoment(preferences, note.createdAt) });
const time = clock.format(DateTime.toDateUtc(note.createdAt));
```

Take `zoneOfMoment` for the time that you write beside an entry: lunch at 13:00 in Berlin still says 13:00 after the flight. To show somebody the days of another person, such as a coach the days of a client, send that person's `timezone`, `pastZones` and `dayStart`. `PastZone` and `TimeOfDay` in the same file are the schemas for the last two.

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
import { addDays } from "@shivaedev/identity/day.ts";
import { AccountClock } from "@shivaedev/identity/server/account-clock/service.ts";

export const ThisWeek = query("thisWeek", {
	*run() {
		const { id } = yield* Subject;
		const today = yield* (yield* AccountClock).today(id);
		return { ticks: yield* (yield* Ticks).since(id, addDays(today, -6)), today };
	},
});
```

**The page is right after midnight by itself.** When the person's day ends, the server runs the open query again and sends the new `today` with its rows. There is nothing to write for it.

- **Return `today` with the rows that depend on it,** and compare with it in the page. A page that asks the browser's clock can say "Today" above yesterday's rows. A page with no such query takes `today` from `get` of the preferences. That is always the day of whoever is signed in, so a coach's page takes the client's from a query of a module that acts for the client.
- **A command takes the day from the page:** `payload: { day: Day, habitId: Schema.String }`. Somebody who ticks "Today" one second after midnight means the day that they saw. A phone that wakes up in the morning shows the old day until it is connected again, a few seconds at most.

The clock answers for any person, so a job can use it too:

- `dayOfMoment(personId, moment)` is the day that a moment belongs to, such as the day of an entry.
- `boundsOfDay(personId, day)` gives `start` and `end`. A row belongs to the day when its time is at or after `start` and before `end`.

For an app in which a day ends when people go to bed, say when it starts:

```ts
export const preferencesRegistration = accountPreferences({ dayStart: "04:00" }) satisfies AppModule;
```

## Let midnight pass in a story

Give the screen's kit the verb `timePasses: page.host.timePasses`, where `page` is what `appScreen` returned. A story starts at noon UTC, and alice, who has saved no zone, lives by UTC:

```ts
yield* ticksToday();
yield* timePasses("13 hours");
yield* findText("Yesterday");
yield* ticksToday();
expect(yield* controlTexts("main li")).toStrictEqual(["Yesterday", "Today"]);
```

Tell it on the open page. A story that asks the server twice gets the new day with its second question, also when an open page would have missed it.

## Count with days

A `Day` is text such as `2026-12-31`, which sorts and compares by time. It is a schema too, for payloads and rows. `Day.make("2026-12-31")` writes one down; a date cut from an ISO moment is refused by the compiler, because it is the day in UTC.

```ts
import { addDays, Day, daysBetween, formatDay, weekdayOf } from "@shivaedev/identity/day.ts";

addDays(today, -1); // yesterday
daysBetween(goal.startedOn, today); // 0 on the first day
weekdayOf(today) === 7; // from Monday, 1, to Sunday, 7
formatDay(today, { day: "numeric", locale: preferences.locale, month: "long", weekday: "long" }); // Thursday, December 31 for "en"
```

To store the weekdays that somebody chose, take the schema `Weekday` from the same file.

## Count per day

`days` gives a query one row for each day, also for days on which nothing happened:

```ts
import { readSql } from "@shivaedev/sql/readSql.ts";
import { notes } from "#modules/notes/model.ts";

const PerDay = Schema.Struct({ day: Day, notes: Schema.Number });

const window = yield* clock.days(personId, { from: addDays(today, -13), to: today });
const days = yield* window.table("days");

const notesPerDay = yield* readSql(PerDay)`
	select days.day::text as day, count(notes.id)::int as notes
	from ${days}
	left join notes on notes.user_id = ${notes.bucket.userId(personId)} and notes.created_at >= days.starts_at and notes.created_at < days.ends_at
	group by days.day order by days.day`;
```

`notes.bucket.userId(personId)` is the id and says whose notes the query reads. With a plain `${personId}` the open page would not count a note that is added.

Both dates are included, and a window has at most 366 days. A longer one fails with `DayWindowLimit`. Where the code fixes the length, as here, that cannot happen, so end `clock.days(…)` with `.pipe(Effect.catchTag("DayWindowLimit", Effect.die))`. A day on which the clocks change is 23 or 25 hours long, and the rows still fall on the right one.
