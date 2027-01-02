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
			action: { label: "Open the invitation", path: `/invite/${Redacted.value(token)}` },
			footer: "If you do not know them, ignore this email.",
			lines: [`${from} wants to share a list with you.`, "The link works for a week."],
			subject: `${from} invited you`,
			to,
		}),
	{ name: "invitations" },
);

export const invitationsRegistration = Invitation.registration satisfies AppModule;
```

`yield* Invitation.enqueue({ from: "Alice", to: "bob@example.com", token })` in a command sends it. Inside a [transaction](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#put-work-in-a-queue) the mail goes out only if the rest is saved.

**A call that mails an address from the browser needs a limit,** such as [`rateLimit`](https://github.com/ShivaeDev/platform/tree/main/packages/rate-limit#readme) for each person, and words of your own. With text from the sender in it, everybody with an account can send spam in your app's name.

The exported registration is all the wiring: `pnpm generate` finds it by `satisfies AppModule`. The app's [description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs) has `jobs`, with [`mailerLayer`](#choose-the-mailer-by-environment) in its `services`.

## Write the mail

The function may read your services, for example to look up a name. Every mail is the same card with your app's icon, the words, one button and the small print, and there is no HTML to write.

- **Keep a one-time link in `Schema.Redacted`,** so that no log shows it. The database still holds it in plain text until the job is deleted.
- **Whoever reads the mail sees `replyTo`,** the address that gets the answer. Do not put one person's address there for another who should not know it.

## Remind somebody before a date

Let a [schedule](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#run-something-at-fixed-times) look once a day for what is due tomorrow, and enqueue a mail for each. A mail that you enqueue weeks ahead with `startAfter` goes out even when the date has changed or the thing is done.

- Give the schedule the `tz` of your users and work out "tomorrow" in the same zone. When people live in different zones, run it every hour and write to those for whom it is nine or later. Keep the date you reminded them of in a column and set it in the same run, so that each gets one mail. Who writes only at nine misses a date that was set at noon. [`AccountClock`](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md#ask-which-day-it-is-for-them) says which day it is for somebody.
- Take the addresses from `addresses(userIds)` of `UserDirectory`, which leaves out guests, people who have left and everybody who has not confirmed their address, because that may be a stranger's. Tell those on the screen what they would miss.
- End the whole run with `.pipe(transact())` from `@shivaedev/sql/transact.ts`. Then all mails of a morning are enqueued together or not at all, and a second try sends none of them twice.

To try it, press **Run now** on the Jobs page of `/admin`.

## Choose the mailer by environment

`mailerLayer(mailLook)` from `@shivaedev/email/server/mailerLayer.ts` prints each mail in the terminal under `pnpm dev` and in tests, with its link. Everywhere else it sends through Resend, and the process that runs the jobs needs three settings:

| Setting          | What to put there                                                         |
| ---------------- | ------------------------------------------------------------------------- |
| `RESEND_API_KEY` | Your Resend API key                                                       |
| `EMAIL_FROM`     | A sender on your Resend domain, such as `Accounts <accounts@example.com>` |
| `PUBLIC_URL`     | The address of your app. Every link in a mail starts with it.             |

**You can go online before you have a Resend account.** While neither `RESEND_API_KEY` nor `EMAIL_FROM` is set, the app does everything except mails, and each mail is a failed job on the Jobs page. People can sign up and sign in with a password, but nobody can reset one, and nobody gets in with a code.

`mailLook` is a `MailLook` with your app's name, icon and colours. The account, error and feedback mails show it too. Its `icon` is the path of a square PNG that anybody can open without signing in, because Gmail does not show an SVG.

## Send Better Auth's emails

`authEmailQueue` writes the mails of the sign-in: confirm an account, reset a password, send [a code to sign in](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/sign-in-with-a-code.md), approve a new address, confirm it, and tell somebody that they already have an account. Their subjects name your app, which the functions below get as `app` from `mailLook`. Give only what you want different, such as the reset mail when `resetPasswordTokenExpiresIn` is not one hour:

```ts
import { authEmailQueue } from "@shivaedev/email/server/authEmailQueue.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const AuthEmails = authEmailQueue({
	copy: {
		ResetPassword: ({ app }) => ({
			action: "Choose a new password",
			footer: "If that wasn't you, ignore this email.",
			lines: ["Someone asked for a new password.", "This link works once, for one day."],
			subject: `Reset your ${app} password`,
		}),
	},
	windows: { AccountAlreadyExists: "1 hour" },
});

export const authEmailsRegistration = AuthEmails.registration satisfies AppModule;
```

Each one gets the message and then `app`, with the `name` from `mailLook` and the `site`, such as `tools.example.org`. Keep the site in the mail with a code: it shows a reader that a copy of your page is not yours.

`windows` is how long a person waits before the same mail goes out again, one minute without it.

Give the mails to the sign-in with `betterAuthMount(AppAuth, { emails: yield* AuthEmails.emails })`.

The links open `/reset-password`, `/sign-in` and `/confirm-email` in your app, so these pages must exist. An app on Effect UI [gets them ready](https://github.com/ShivaeDev/platform/tree/main/packages/account#readme), and React has [the last one](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#confirm-the-email-address).

## When Resend refuses an email

The [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#make-the-jobs-page-easy-to-read) and the log name the status and the type, such as `Resend could not deliver the email: 422 validation_error`. Look up the rest in Resend's own log, because its message can quote the recipient and stays hidden here.

A mail that is wrong itself, such as one to a malformed address, fails at once. Everything else, such as a wrong key, is [tried again](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#when-a-job-fails) for about a quarter of an hour. After you have repaired a setting, run the failed ones again on the Jobs page.

A second try never sends a mail twice within a day, because Resend recognises the job.

## Test it

`inbox()` from `@shivaedev/test-kits` stands in for Resend, and a story [reads the mail and follows its link](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#email-delivery).
