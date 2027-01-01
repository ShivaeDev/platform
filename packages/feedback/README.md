# @shivaedev/feedback

Lets the people who use an app tell you what gets in their way: from a button, from the page that says something broke, and when a button they press again and again does nothing. You read all of it in the admin area, newest first, and get a mail for each message.

```ts
// src/server/feedbackRegistration.ts, which your app finds by itself
import { feedback } from "@shivaedev/feedback/server/feedback.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { AppAuth } from "#server/AppAuth.ts";

export const feedbackRegistration = feedback(AppAuth) satisfies AppModule;
```

The browser names two contracts and one part:

```ts
// src/client/api.ts
import { Feedback } from "@shivaedev/feedback/generated/Feedback.ts";
import { Inbox } from "@shivaedev/feedback/generated/Inbox.ts";

export const { api, client } = connect({ ...contracts, account: Account, feedback: Feedback, inbox: Inbox });
```

```ts
// src/client/app.ts
import { feedbackPart } from "@shivaedev/feedback/client/ui/feedbackPart.ts";

export const app = sessionApp(AppRoute, {
	// what stands here already stays
	parts: [feedbackPart],
});
```

The inbox is a page of the [admin area](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#admin-pages), and what people wrote about an error stands beside it on the Errors page. `pnpm generate` adds both:

```ts
// src/client/admin/FeedbackPage.ts
import { FeedbackInbox } from "@shivaedev/feedback/client/ui/admin/FeedbackInbox.ts";

export const FeedbackPage = page("/admin/feedback", { title: "Feedback", view: (h) => FeedbackInbox(h), who: ReadErrors });

// src/client/admin/ErrorsPage.ts
import { ErrorList } from "@shivaedev/admin/client/ui/ErrorList.ts";
import { AboutError } from "@shivaedev/feedback/client/ui/admin/AboutError.ts";

export const ErrorsPage = page("/admin/errors", {
	title: "Errors",
	view: (h) => ErrorList(h, { beside: AboutError }),
	who: ReadErrors,
});
```

`pnpm migrate` makes the table, and that is the whole setup. `feedbackPart` asks by itself: below a page that broke, and once when somebody presses something four times and nothing happens. **Without it the app compiles, and nobody is asked.** An app whose screens are React [names modules instead](https://github.com/ShivaeDev/platform/blob/main/packages/feedback/docs/react.md).

## Place the button

`SendFeedback` opens the form from any button or row of the [kit](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme), for example in a menu:

```ts
import { SendFeedback } from "@shivaedev/feedback/client/ui/SendFeedback.ts";

SendFeedback(h, ListRow(h, "Send feedback", { icon: MessageIcon }));
```

It belongs on pages for people who are signed in. Text that somebody has typed and not sent is there when they open the form again.

## What goes along

The person reads under the field, in plain words, that this goes along:

| Goes along                         | For example                            |
| ---------------------------------- | -------------------------------------- |
| Their name and email address       | Bob, bob@example.com                   |
| The page they are on, as a pattern | `/notes/:noteId`                       |
| Their last ten steps               | `/notes, /notes/:noteId, notes.rename` |
| The version of the app             | The commit that Railway deployed       |

Steps are pages and commands by their name. What somebody typed elsewhere, which note it was, and a picture of the screen never go along.

A person can send five messages an hour. A message is kept until their account is deleted, and it is part of what they get when they export their data. **Done** takes it off your lists and does not delete it.

## Hear of it

Everybody whose role has [`ReadErrors`](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what) can open the inbox and gets the mails. Reply to such a mail and your answer goes to the person who wrote. The address in the inbox opens a mail that quotes their words. The mails need the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme) in `jobs.services` of your app's description. Without it, the inbox is all there is. After 20 mails in an hour the rest is only in the inbox, and so is what a [guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) writes.

## When something breaks

A page that throws, or that the server could not answer because of a bug, shows the same field under its message. A lost connection does not, because there is nothing to tell you. What a person writes there is in the inbox and also on the Errors page, beside the error they saw. When the same error has happened to somebody else before they press Send, their words are only in the inbox.

Four quick presses on something that does not react bring one quiet question, "Is something not working?", for 20 seconds and once until the page is loaded again.

## Install

An application on `@shivaedev/platform` already has it. Any other adds it with:

```sh
pnpm add @shivaedev/feedback effect
```
