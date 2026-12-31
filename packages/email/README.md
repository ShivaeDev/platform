# @shivaedev/email

Sends the mails of your app through Resend. You write the words and one link. A job sends the mail and tries again when Resend is down.

```ts
import { Effect, Redacted, Schema } from "effect";
import { defineEmailQueue } from "@shivaedev/email/server/defineEmailQueue.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const Invitation = defineEmailQueue(
	Schema.Struct({ from: Schema.String, to: Schema.String, token: Schema.Redacted(Schema.String) }),
	({ from, to, token }) =>
		Effect.succeed({
			to,
			subject: `${from} invited you`,
			lines: [`${from} wants to share a list with you.`, "The link works for a week."],
			action: { label: "Open the invitation", path: `/invite/${Redacted.value(token)}` },
			footer: "If you do not know them, ignore this email.",
		}),
	{ name: "invitations" },
);

export const invitationsRegistration = Invitation.registration satisfies AppModule;
```

`yield* Invitation.enqueue({ from: "Alice", to: "bob@example.com", token })` in a command sends it. Inside a [transaction](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#put-work-in-a-queue) the mail goes out only if the rest is saved.

**A call that mails an address from the browser needs a limit,** such as [`rateLimit`](https://github.com/ShivaeDev/platform/tree/main/packages/rate-limit#readme) for each person, and words of your own. With text from the sender in it, everybody with an account can send spam in your app's name.

The exported registration is all the wiring: `pnpm generate` finds it. An app from `create-app` already has everything else. In your own app, the [description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs) needs `jobs`, with [`mailerLayer`](#choose-the-mailer-by-environment) in its `services`.

## Write the mail

The function may read your services, for example to look up a name. It returns:

| Part      | What it is                                                                         |
| --------- | ---------------------------------------------------------------------------------- |
| `to`      | The address it goes to                                                             |
| `subject` | The subject                                                                        |
| `heading` | Optional larger first line                                                         |
| `lines`   | The paragraphs. `{ bold, rest }` starts one in bold.                               |
| `action`  | The one link: its `label` and the `path` in your app                               |
| `footer`  | Optional small print, or a second link with a `label` and a `path`                 |
| `replyTo` | Optional address that gets the answer to the mail. Whoever reads the mail sees it. |

Keep a one-time link in `Schema.Redacted`, so that no log shows it. The database still holds it in plain text until the job is deleted.

## Remind somebody before a date

A schedule looks once a day for what is due tomorrow and puts a mail for each into the queue. Whoever brought the drill back in the meantime gets none, and a changed date needs no work:

```ts
import { DateTime, Effect, Schema } from "effect";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { DueTomorrow } from "#modules/loans/server/DueTomorrow.ts";

const tz = "Europe/Berlin";
const Due = Schema.Struct({ tool: Schema.String, userId: Schema.String });

const remind = Effect.gen(function* () {
	const today = DateTime.setZone(yield* DateTime.now, yield* DateTime.zoneMakeNamedEffect(tz));
	const tomorrow = DateTime.formatIsoDate(DateTime.add(today, { days: 1 }));
	const due = yield* readSql(Due)`select tool, user_id from loans where returned_at is null and due_on = ${tomorrow}::date`;
	const addresses = yield* (yield* UserDirectory).addresses(due.map(({ userId }) => userId));
	yield* Effect.forEach(due, ({ tool, userId }) => {
		const to = addresses.get(userId);
		return to === undefined ? Effect.void : DueTomorrow.enqueue({ to, tool });
	});
}).pipe(transact());

const RemindBorrowers = defineSchedule({ cron: "0 9 * * *", name: "remind-borrowers", schedule: { tz } });

export const remindBorrowers = RemindBorrowers.run(remind);
```

`DueTomorrow` is a mail like the invitation above. [List `remindBorrowers`](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#connect-the-jobs-to-the-app) under `jobs` in the registration of your module, and press **Run now** on the Jobs page of `/admin` to try it. All mails of a morning go into the queue together or not at all.

This library is in one town, so everybody's morning is the same. When people live in different zones, let the schedule run every hour with `cron: "0 * * * *"` and without `tz`, and write only to those for whom it is nine:

```ts
import { DateTime, Effect } from "effect";
import { AccountPreferencesStore } from "@shivaedev/identity/server/account-preferences/service.ts";

const isNineFor = Effect.fnUntraced(function* (userId: string) {
	const { timezone } = yield* (yield* AccountPreferencesStore).get(userId);
	const theirs = DateTime.setZone(yield* DateTime.now, yield* DateTime.zoneMakeNamedEffect(timezone));
	return DateTime.getPart(theirs, "hour") === 9;
});
```

Which day it is for them says [`AccountClock`](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md#ask-which-day-it-is-for-them). The same page has the line that registers both.

## Give your mails your app's look

Every mail is the same card with your icon and name, the words, one button and the small print. Say once what is yours, and the account, error and feedback mails show it too:

```ts
import type { MailLook } from "@shivaedev/email/server/MailLook.ts";

export const mailLook: MailLook = {
	name: "Example",
	icon: "/app-icon.png",
	light: { background: "#faf7f2", card: "#ffffff", text: "#1c1917", quietText: "#57534e", button: "#b45309", buttonText: "#ffffff" },
	dark: { background: "#0c0a09", card: "#1c1917", text: "#fafaf9", quietText: "#a8a29e", button: "#f59e0b", buttonText: "#1c1917" },
};
```

`icon` is a square PNG that anybody can open without signing in. Gmail does not show an SVG. Some mail programs ignore the dark colours, and an app cannot change that.

## Choose the mailer by environment

`mailerLayer(mailLook)` from `@shivaedev/email/server/mailerLayer.ts` prints each mail in the terminal under `pnpm dev` and in tests, with its link. Everywhere else it sends through Resend, and the worker needs three settings:

| Setting          | What to put there                                                         |
| ---------------- | ------------------------------------------------------------------------- |
| `RESEND_API_KEY` | Your Resend API key                                                       |
| `EMAIL_FROM`     | A sender on your Resend domain, such as `Accounts <accounts@example.com>` |
| `PUBLIC_URL`     | The address of your app. Every link in a mail starts with it.             |

A worker that misses one stops at its start and names it.

**You can go online before you have a Resend account.** While neither `RESEND_API_KEY` nor `EMAIL_FROM` is set, the worker runs and does everything except mails. Each mail fails on the Jobs page and says what to set. People can sign up and sign in, but nobody can reset a password.

## Send Better Auth's emails

`authEmailQueue` writes the five mails of the sign-in: confirm an account, reset a password, approve a new address, confirm it, and tell somebody that they already have an account. Give only what you want different:

```ts
import { authEmailQueue } from "@shivaedev/email/server/authEmailQueue.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const AuthEmails = authEmailQueue({
	windows: { AccountAlreadyExists: "1 hour" },
	copy: {
		ResetPassword: () => ({
			subject: "Reset your Example password",
			lines: ["Use this link to choose a new Example password."],
			action: "Choose a new password",
		}),
	},
});

export const authEmailsRegistration = AuthEmails.registration satisfies AppModule;
```

Give the mails to the sign-in with `betterAuthMount(AppAuth, { emails: yield* AuthEmails.emails })`.

A reset opens `/reset-password` in your app, the mail about an existing account `/sign-in`, and a confirmation `/confirm-email`. An app on Effect UI [gets these pages ready](https://github.com/ShivaeDev/platform/tree/main/packages/account#readme), and React has [the last one](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#confirm-the-email-address).

- **`windows`** is how long a person waits before the same mail goes out again. It is one minute.
- **`copy`** gets the message, with `to` and `url`, and returns the words.

When the mail cannot be queued, the person sees the refusal `EMAIL_UNAVAILABLE`.

## When Resend refuses an email

The [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#make-the-jobs-page-easy-to-read) and the log name the status and the type, such as `Resend could not deliver the email: 422 validation_error`. Resend's own message can quote the recipient, so it stays hidden.

| What Resend says                                        | What happens                                                 |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| The mail itself is wrong, such as a malformed address   | It fails at once.                                            |
| Too many mails, 429                                     | It waits as long as Resend asks. That does not use up a try. |
| Anything else, such as a wrong key or a lost connection | It is tried ten times in 8 to 17 minutes.                    |

After you have repaired a setting, run the failed ones again on the Jobs page.

A worker that crashes right after it sent a mail sends it again, but the person gets it once: within a day, Resend recognises the second copy by its job.

## Test it

`inbox()` from `@shivaedev/test-kits` stands in for Resend, and a story [reads the mail and follows its link](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#email-delivery).

## Install

An application on `@shivaedev/platform` already has it. Any other adds it with:

```sh
pnpm add @shivaedev/email effect
```
