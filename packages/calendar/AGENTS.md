# @shivaedev/calendar

This package puts the events of a Platform application into people's calendars. Anybody can add one from a link, as an iCalendar file. For a person who connects their Google Calendar, it also reads when they are busy and keeps the events in a calendar that it makes for itself in their account. Applications own their screens, what an event says and when to write one. This package owns the event's shape, the file, the consent, the stored access, the calls to Google and the stand-in for Google in an application's stories.

Both ways take one `CalendarEvent`. Before you add a field to it, find out what an iPhone, Google and Outlook show for it, and leave it out when one of them ignores it. A link holds the whole event, and installed applications send the links of their version for months, so what an old one holds stays readable.

Ask Google for as little as possible. The two permissions let the application see busy times and touch only the calendars it made, so nobody's private appointments can be read, changed or lost through it. A feature that needs a wider permission is a decision for the maintainer, because Google then asks every application for a review.

Only the person who started a connection can finish it, and Google's answer never goes to an address outside the application. Keep both when you change how a person comes back from Google: without them somebody could connect a stranger's calendar to their own account.

The fake Google in `src/test-support` is written from [Google's documentation](https://developers.google.com/workspace/calendar/api/v3/reference), and nothing here has run against the real one. When you learn how Google really answers, correct the fake first and the code after it.

When goals conflict, the privacy of the person's calendar comes first, then telling them that the access is lost, then an event that appears once and in its last state, then speed.
