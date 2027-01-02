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

The time zone and the language then come from the browser or phone, once: a sign-in from a hotel does not move somebody's days. [`TimeZoneNote`](https://github.com/ShivaeDev/platform/tree/main/packages/account#the-menu-and-the-account-page) offers the new zone to somebody who has moved. A settings page reads and changes the values with `get` and `set` of the contract in `@shivaedev/identity/generated/AccountPreferences.ts`. Somebody without any has `UTC`, `en` and `metric`.

In an app in which a day ends when people go to bed, write `accountPreferences({ dayStart: "04:00" })`.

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

When the person's day ends, the server runs the open query again and sends the new `today` with its rows.

- **Return `today` with the rows that depend on it,** and compare with it in the page. A page that asks the browser's clock can say "Today" above yesterday's rows.
- **A command takes the day from the page:** `payload: { day: Day, habitId: Schema.String }`. Somebody who ticks "Today" one second after midnight means the day that they saw.

The clock answers for any person, so a job can use it too. `dayOfMoment(personId, moment)` is the day that an entry belongs to. `boundsOfDay(personId, day)` gives `start` and `end`, and a row belongs to the day when its time is at or after `start` and before `end`.

A `Day` from `@shivaedev/identity/day.ts` is text such as `2026-12-31`, which sorts by time, and a schema for payloads and rows. The same file has `addDays`, `daysBetween`, `weekdayOf` and `formatDay`, and the schema `Weekday`. `Days` is from one day to another, which people [book in a calendar](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/book-days.md).

## Show a month

`Month` from `@shivaedev/identity/month.ts` is text such as `2026-12`, which sorts by time, and a schema. The same file has:

- `monthOf(day)` and `addMonths(month, -1)`
- `daysOfMonth(month)`, its first and last day as `{ from, to }`
- `formatMonth(month)`, "December 2026" in the language of the device. A mail adds `{ locale }`, a chart `{ month: "short" }` for "Dec", and for more than a year also `year: "2-digit"`.

A page keeps the month in its address and leads to the others:

```ts
// in page(…)
search: { month: Schema.optional(Month) },
// in its view: arrows to the month before and the one after
MonthLinks(h, month, { href: (other) => AppRoute.BudgetPage.href({ search: { month: other } }) }),
```

The query takes that month, or the one of `today` from `AccountClock`:

```ts
const month = asked ?? monthOf(today);
const { from, to } = daysOfMonth(month);
// where: { spentOn: { gte: from, lte: to }, userId }
```

For a chart of twelve months, ask for all of them at once and fill those without a row, which `group by` leaves out: `Array.makeBy(12, (index) => addMonths(month, index - 11))`.

**Do not cut the month from a `timestamptz`,** because that is the month in UTC. Take the `start` and `end` of `clock.days(userId, daysOfMonth(month))`, or for totals join [its days](#count-per-day) and group by `to_char(days.day, 'YYYY-MM')`.

## The day at a place

A flat's cleaning plan, a studio's lessons and a shop's opening hours follow the clock where they are, wherever the reader is. Give the place a text column for its zone, `zone: Schema.TimeZoneNamedFromString` in the model and in the payload, which refuses a zone that does not exist. Then ask for its day:

```ts
import { mondayOf } from "@shivaedev/identity/day.ts";
import { todayIn } from "@shivaedev/identity/server/todayIn.ts";

const week = mondayOf(yield* todayIn(flat.zone));
```

An open page reads again when the day is over there, as with `AccountClock`. Everything in `@shivaedev/identity/accountDays.ts` takes such a zone too:

```ts
const startsAt = momentOfClock(studio.zone, { date: day, time: "15:30" }); // None for an hour that the clock skips or shows twice
const { dayOfMoment } = accountDays(studio.zone);
const { date, time } = clockOfMoment(studio.zone, lesson.startsAt);
```

The form that starts the flat sends the zone of the browser, `NewFlat(h, { zone: DateTime.zoneMakeLocal() })`. Leave it out of later edits, or one from a holiday moves every plan. Somebody may have started the flat on a holiday, so show `flat.zone.id` on its page with a command of its own that changes it. In a text write `flat.zone.id` too, because the zone itself reads "TimeZone.Named(Europe/Berlin)". A changed zone moves the days that are counted from moments, so keep the `Day` with what was done. What is planned by the clock there needs a new moment, in the same transaction: `momentOfClock(zone, clockOfMoment(studio.zone, lesson.startsAt))`.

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

**Write `notes.bucket.userId(personId)` and not `${personId}`,** or the open page does not count a note that is added. A window that is longer than 366 days fails with `DayWindowLimit`. Where the code fixes the length, as here, end `clock.days(…)` with `.pipe(Effect.catchTag("DayWindowLimit", Effect.die))`.

## Show and read a time

A person who travels changes their zone, and their earlier days and times stay as they were. So a page that shows a time needs the zone of that moment, not the one of now: lunch at 13:00 in Berlin still says 13:00 after the flight. `get` returns what that takes, `timezone`, `pastZones` and `dayStart`:

```ts
import { DateTime } from "effect";
import { accountDays, zoneOfMoment } from "@shivaedev/identity/accountDays.ts";

const day = accountDays(preferences).dayOfMoment(note.createdAt);

const clock = new Intl.DateTimeFormat(preferences.locale, { timeStyle: "short", timeZone: zoneOfMoment(preferences, note.createdAt) });
const time = clock.format(DateTime.toDateUtc(note.createdAt));
```

To show somebody the days of another person, such as a coach the days of a client, send that person's three values and their `today` with a query of yours. `get` always answers for whoever is signed in.

In a form, `clockOfMoment(preferences, moment)` from the same file gives the text for a date and a time input, and `momentOfClock(preferences, typed, shown)` reads it back in the person's zone. Read it in the form's `run` and send the moment, because the text alone does not say whose clock it means. It answers `None` for an empty input and for an hour that the clock skips or shows twice. Pass the moment that is edited as `shown`, or its seconds are lost when somebody leaves the inputs alone.

## Let midnight pass in a story

Give the screen's kit the verb `timePasses: page.host.timePasses`, where `page` is what `appScreen` returned. A story starts at noon UTC, and alice lives by UTC. `host.signedIn("alice", { timezone: "Asia/Tokyo" })` lets her live elsewhere:

```ts
yield* ticksToday();
yield* timePasses("13 hours");
yield* findText("Yesterday");
yield* ticksToday();
expect(yield* controlTexts("main li")).toStrictEqual(["Yesterday", "Today"]);
```

Tell it on the open page. A story that asks the server twice gets the new day with its second question, also when an open page would have missed it.
