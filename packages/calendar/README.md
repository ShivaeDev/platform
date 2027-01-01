# @shivaedev/calendar

Connects a person's Google Calendar to your app. You can ask when they are busy, and put your own events into their calendar, change them and take them away. An event of yours is a session somebody booked, for example.

```ts
import { Effect } from "effect";
import { Calendar } from "@shivaedev/calendar/server/calendar/service.ts";

export const book = Effect.fn("book")(function* (coach: string, booking: { id: string; start: Date; end: Date }) {
	const calendar = yield* Calendar;
	const busy = yield* calendar.busy(coach, { start: booking.start, end: booking.end });
	if (busy.length > 0) {
		return "taken";
	}
	yield* calendar.put(coach, { ...booking, title: "Session" });
	return "booked";
});
```

`coach` is a user id of yours, and `booking.id` is your own id for the event.

**It has never run against the real Google.** Its tests use a stand-in written from Google's documentation. Try it once with your own account before you give it to people.

## What Google lets the app do

The app may see when the person is busy, and use a calendar that it makes itself. So it never sees what a private appointment is about, and cannot change one. You can tell people so.

**Busy times come from the person's main calendar only.** Your own events stand in the calendar that the app makes and are not among them, so check those in your own tables.

## Add it to the app

1. Make the tables, with a numbered migration of yours that exports `calendarMigration`:

   ```ts
   export { calendarMigration as default } from "@shivaedev/calendar/server/calendarMigration.ts";
   ```

2. Add the services to a module's [`services`](https://github.com/ShivaeDev/platform/tree/main/packages/server#put-your-modules-in). The name is what people see at Google:

   ```ts
   import { Layer } from "effect";
   import { FetchHttpClient } from "effect/http";
   import { calendarLayer } from "@shivaedev/calendar/server/calendarLayer.ts";
   import { googleCalendarLayer } from "@shivaedev/calendar/server/googleCalendarLayer.ts";

   export const calendars = calendarLayer.pipe(
   	Layer.provide(googleCalendarLayer({ calendarName: "Notes" })),
   	Layer.provide(FetchHttpClient.layer),
   );
   ```

3. Return `calendarCallback` from `@shivaedev/calendar/server/calendarCallback.ts` in the [`routes` of the web process](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app). Google sends people back to it.
4. Set `COLUMN_ENCRYPTION_KEY`, which [seals Google's token in the database](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/private-fields.md), and the two values from Google below.

## Get the values from Google

In the [Google Cloud console](https://console.cloud.google.com/), in a project of yours:

1. Turn on the **Google Calendar API** in the API library.
2. Under **Google Auth Platform**, fill in **Branding**. Choose **External** under **Audience**, and then **Publish app**. **While the app is in testing, Google ends every connection after seven days.**
3. Under **Data Access**, add the scopes `https://www.googleapis.com/auth/calendar.freebusy` and `https://www.googleapis.com/auth/calendar.app.created`. This page also says whether Google calls one of them sensitive.
4. Under **Clients**, create a client of the type **Web application** with the redirect URI `https://your-app.example/calendar/callback`. The address in front is your `PUBLIC_URL`. To try it with `pnpm dev`, add `http://127.0.0.1:5173/calendar/callback` as well.

Put the client's ID into `GOOGLE_CALENDAR_CLIENT_ID` and its secret into `GOOGLE_CALENDAR_CLIENT_SECRET`. Without the ID the app starts, and `connection` answers `not offered`.

If a scope is sensitive, people see a warning until Google has [reviewed the app](https://support.google.com/cloud/answer/13464323), and at most 100 people can connect before that.

## Connect a person

Two commands do it. The first gives the address of Google's page, which your screen opens. The second finishes when the person is back:

```ts
import { command } from "@shivaedev/contract/operation.ts";
import { CalendarAnswer } from "@shivaedev/calendar/CalendarAnswer.ts";
import { Calendar } from "@shivaedev/calendar/server/calendar/service.ts";
import { Subject } from "@shivaedev/identity/subject.ts";

export const ConnectCalendar = command("connectCalendar", {
	*run() {
		const { id } = yield* Subject;
		return yield* (yield* Calendar).connect(id, "/settings/calendar");
	},
});

export const FinishCalendar = command("finishCalendar", {
	payload: CalendarAnswer,
	*run(answer) {
		const { id } = yield* Subject;
		return yield* (yield* Calendar).finish(id, answer);
	},
});
```

Google brings the person back to `/settings/calendar?state=…&code=…`. That page calls `finishCalendar` with the `state` and, if there is one, the `code`. In a phone app, pass an address with the app's own scheme, such as `com.example.notes://settings/calendar`.

| `finish` answers | What happened                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `connected`      | The calendar is connected.                                                                                  |
| `declined`       | The person said no, or left out one of the two permissions.                                                 |
| `expired`        | More than ten minutes went by, the answer was used already, or somebody else began it. They can start over. |

`connection(owner)` says how it stands. Show `access lost` to the person, because only connecting again helps.

`disconnect(owner)` gives the access back to Google and forgets the token. The calendar with your events stays in the person's account. **Call it before you delete an account too,** or your app keeps its access at Google.

## Keep an event up to date

`put` makes the event, or changes it when it is there already. `remove` takes it away. Both may run twice.

Google may be down for a while, so call them from a [job](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme) that tries again, and queue it in the transaction that saves the booking. Let the job read the booking as it is now, so that the last change wins.

The failures are in `@shivaedev/calendar/failures.ts`. Only `CalendarUnavailable` is worth another try: Google did not answer or refused. With `CalendarNotConnected` and `CalendarAccessLost` the person has to connect first, so catch these two in the job and let it end.

**When somebody deletes your app's calendar at Google, the events from before do not come back.** The next `put` makes a new calendar with that one event.

## Test it

`fakeGoogleCalendar()` stands in for Google in your app's stories. Give its `layer` to `calendarLayer` in place of `googleCalendarLayer`:

```ts
import { fakeGoogleCalendar } from "@shivaedev/calendar/server/fakeGoogleCalendar.ts";

const google = fakeGoogleCalendar();

yield* google.isBusy("ada@gmail", [{ start: new Date("2026-03-03T09:00:00Z"), end: new Date("2026-03-03T10:00:00Z") }]);
yield* google.connected("ada", "ada@gmail");
const events = yield* google.events("ada@gmail");
```

`connected` connects the user `ada` without a visit to Google. For the visit itself, pass the address from `connect` to `agree` or `decline` and open the address you get back. `takeAccessAway` is what a person does in their Google account.

## Install

An application on `@shivaedev/platform` already has it. A library adds it with:

```sh
pnpm add @shivaedev/calendar effect
```
