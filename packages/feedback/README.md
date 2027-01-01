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

`pnpm migrate` makes the table, and that is the whole setup. `feedbackPart` asks by itself: below a page that broke, and once when somebody quickly presses something four times and nothing happens. **Without it the app compiles, and nobody is asked.** An app whose screens are React [names modules instead](https://github.com/ShivaeDev/platform/blob/main/packages/feedback/docs/react.md).

## Place the button

`SendFeedback` opens the form from any button or row of the [kit](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme), for example in a menu:

```ts
import { SendFeedback } from "@shivaedev/feedback/client/ui/SendFeedback.ts";

SendFeedback(h, ListRow(h, "Send feedback", { icon: MessageIcon }));
```

It belongs on pages for people who are signed in.

## What goes along

With the words go the person's name and email address, the page they are on as a pattern such as `/notes/:noteId`, the names of their last ten pages and commands, and the version of the app. The form says so, and your privacy page should too. What somebody typed elsewhere, which note it was and a picture of the screen never go along.

A message is kept until its writer's account is deleted, and it is in the copy of their data. **Done** takes it off your lists and does not delete it.

## Hear of it

Everybody whose role has [`ReadErrors`](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what) can open the inbox and gets the mails. Your reply to such a mail goes to the person who wrote. The mails need the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme) in `jobs.services` of your app's description. **Without it, no mail is sent and nothing says so.** After 20 mails in an hour the rest is only in the inbox, and so is what a [guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) writes.

## Install

An application on `@shivaedev/platform` already has it. Any other adds it with:

```sh
pnpm add @shivaedev/feedback effect
```
