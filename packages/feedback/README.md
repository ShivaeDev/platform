# @shivaedev/feedback

Lets the people who use an app tell you what gets in their way: from a button, from the page that says something broke, and when a button they press again and again does nothing. You read all of it in the admin area, newest first, and get a mail for each message.

```ts
// src/server/feedbackRegistration.ts, which your app finds by itself
import { feedback } from "@shivaedev/feedback/server/feedback.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { AppAuth } from "#server/AppAuth.ts";

export const feedbackRegistration = feedback(AppAuth) satisfies AppModule;
```

```ts
import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { feedbackScreen } from "@shivaedev/feedback/client/admin/feedbackScreen.ts";
import { feedbackModule } from "@shivaedev/feedback/client/feedbackModule.ts";
import { adminScreens } from "#generated/client/adminScreens.ts";
import { modules } from "#generated/client/modules.ts";

export const appModules = [...modules, feedbackModule, adminApp({ screens: [...adminScreens, feedbackScreen] })] as const;
```

An app on Effect UI [names a part and the pages of the inbox](https://github.com/ShivaeDev/platform/blob/main/packages/feedback/docs/effect-ui.md) instead of these modules, and its buttons are there too.

That is the whole setup. `pnpm migrate` makes the table, and the crash page and the inbox at `/admin/feedback` are there.

## Place the button

```tsx
import { FeedbackButton } from "@shivaedev/feedback/client/FeedbackButton.ts";

export function AccountMenu() {
	return <FeedbackButton className="rounded-md border px-4">Send feedback</FeedbackButton>;
}
```

It is an ordinary button with your classes and your text, and it opens the dialog. Put it where a signed-in person looks for help. The dialog uses the colours of [the app's theme](https://github.com/ShivaeDev/platform/tree/main/packages/build#readme).

## What goes along

The person reads under the field, in plain words, that this goes along:

| Goes along                         | For example                            |
| ---------------------------------- | -------------------------------------- |
| Their name and email address       | Bob, bob@example.com                   |
| The page they are on, as a pattern | `/notes/$noteId`                       |
| Their last ten steps               | `/notes, /notes/$noteId, notes.rename` |
| The version of the app             | The commit that Railway deployed       |

Steps are pages and commands by their name. What somebody typed elsewhere, which note it was, and a picture of the screen never go along.

A person can send five messages an hour. A message is kept until their account is deleted, and it is part of what they get when they export their data. **Done** takes it off your lists and does not delete it.

## Hear of it

Everybody whose role has [`ReadErrors`](https://github.com/ShivaeDev/platform/tree/main/packages/admin#choose-who-may-do-what) can open the inbox and gets the mails. Reply to such a mail and your answer goes to the person who wrote. The address in the inbox opens a mail that quotes their words. The mails need the [mailer](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme) in `jobs.services` of your app's description. Without it, the inbox is all there is. After 20 mails in an hour the rest is only in the inbox, and so is what a [guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) writes.

## When something breaks

A page that throws, or that the server could not answer because of a bug, shows the same field under its message. A lost connection does not, because there is nothing to tell you. What a person writes there is in the inbox and also on the Errors page, beside the error they saw. When the same error has happened to somebody else before they press Send, their words are only in the inbox.

Four quick presses on something that does not react bring one quiet question, "Is something not working?", for 20 seconds and once until the page is loaded again. Your shell has to show the modules' [`overlays`](https://github.com/ShivaeDev/platform/tree/main/packages/react#start-the-app) for it, as the shell of create-app does.

## Install

An application on `@shivaedev/platform` already has it. Any other adds it with:

```sh
pnpm add @shivaedev/feedback effect
```

The client also needs `react`, `@effect/atom-react`, `@shivaedev/react` and `@tanstack/react-router`.
