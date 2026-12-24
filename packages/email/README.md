# @shivaedev/email

Send transactional email through Resend with the same Effect services and durable jobs as the rest of your application. Share the delivery machinery once, and let each feature describe its own messages.

## Why you want this

A reminder or an invitation needs more than an HTTP call: a durable payload, a text and an HTML version, full links, retries, idempotency and an inbox a story can read. You write the words and one link. Platform adds the rest:

```ts
import { Effect, Redacted, Schema } from "effect";
import { defineEmailQueue } from "@shivaedev/email/server/defineEmailQueue.ts";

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

const invite = Invitation.enqueue({ from: "Alice", to: "bob@example.com", token: Redacted.make("one-time-token") });
```

## Using it

### Write an email

`defineEmailQueue(schema, write, { name })` accepts an object Schema or an object union, and an Effect that writes a `Letter` from `@shivaedev/email/server/letter.ts`. It can read application services. `name` is the pg-boss queue name; give each queue its own.

| Part      | What it is                                                                                          |
| --------- | --------------------------------------------------------------------------------------------------- |
| `to`      | The address it goes to.                                                                             |
| `subject` | The subject.                                                                                        |
| `lines`   | The paragraphs. A line break inside one stays a line break.                                         |
| `action`  | The one link: its `label` and the `path` in your app.                                               |
| `footer`  | Optional small print, or a second link with a `label` and a `path`.                                 |
| `replyTo` | Optional address that gets the answer when somebody presses Reply. The reader of the email sees it. |

Platform reads the sender from `EMAIL_FROM` (default `Accounts <onboarding@resend.dev>`), resolves each path against `PUBLIC_URL`, escapes your words for HTML and makes the text and the HTML version. Account emails, error emails and feedback emails are written the same way.

Use `Schema.Redacted(Schema.String)` for one-time links and keep them wrapped until you write the letter. The jobs codec durably stores the value and restores its Redacted wrapper in the worker. Redaction masks diagnostics; it does not encrypt PostgreSQL storage.

### Give the email your own look

`layout`, beside `name`, wraps the HTML in the application's own document, such as its name, header, button and colours. It receives the parts of one email and returns the whole HTML body: `subject`, `body` (the `lines`, each in its own `<p>` element, joined by newlines), `action` (`href` and `label`) and `footer` (the text without an element, or the second link as an `<a>` element; absent when the letter has none). Platform has already escaped every one of these strings for HTML, replacing `&`, `<`, `>` and `"` with `&amp;`, `&lt;`, `&gt;` and `&quot;`, so a layout interpolates them as they are into element content or double-quoted attributes and adds only its own constant markup; single quotes are not escaped, so do not put a part inside a single-quoted attribute. The subject header and the text body stay unescaped and do not pass through the layout. Without `layout`, the HTML is the body paragraphs, the link in its own paragraph and the footer paragraph.

```ts
import type { EmailLayout } from "@shivaedev/email/server/letter.ts";

export const exampleLayout: EmailLayout = ({ subject, body, action, footer }) => `<!doctype html>
<html>
	<head><title>${subject}</title></head>
	<body style="font-family: sans-serif">
		<h1 style="color: #b45309">Example</h1>
		${body}
		<p><a href="${action.href}" style="background: #b45309; color: #fff; padding: 12px 20px">${action.label}</a></p>
		${footer === undefined ? "" : `<p style="color: #78716c">${footer}</p>`}
	</body>
</html>`;
```

### Compose the web process and worker

`registration` is the queue's server module. Export it from any application source file, with `AppModule` from `@shivaedev/server/AppModule.ts`:

```ts
export const invitationsRegistration = Invitation.registration satisfies AppModule;
```

The generated server module list then queues in the web process, sends in the worker and lists the queue on the admin Jobs page. When the [app's description has `jobs`](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs), the host connects both to pg-boss, and your migration step makes its tables. `enqueue(message)` reads the queue's `Jobs` service, which operations and jobs of every module can use, and returns the native optional job id. `queue` and `Jobs` remain available for native jobs composition and diagnostics.

The worker needs a mailer, usually [`mailerLayer()`](#choose-the-mailer-by-environment) in `jobs.services` of your app's description.

`Mailer` from `@shivaedev/email/server/log-mailer/service.ts` is a service defined through `@shivaedev/service`. Its `send(email, idempotencyKey)` method reports typed `MailerError`, jobs `PermanentFailure` or native jobs `RetryAt` failures. Its default implementation owns no initializer state and declares no dependencies; the development send operation is traced as `Mailer.send`. `resendMailerLayer()` reads `RESEND_API_KEY` with `Config.Redacted`. An application whose key lives under another name passes that `Config`, such as `resendMailerLayer(Config.Redacted("MAIL_API_KEY"))`, and a story passes `Config.succeed(Redacted.make("re_story"))`. The Resend SDK bridge stays in the adapter, and consumers provide one mailer Layer. `Mailer.layer` writes the message instead of sending it. Under `NODE_ENV=development` or `test` it prints the sender, recipient, subject, idempotency key and text body through Effect's `Console`, which log redaction does not touch, so a developer can open the confirm or reset link from the terminal. In a deployment, which is any other `NODE_ENV` value or none, it writes an `Email` log record instead, and the jobs worker and host redactors mask the link's query values in it.

The email worker sends its job id as Resend's idempotency key on every attempt. Ordinary failures keep the retries that every job has: ten attempts over 8 to 17 minutes. An email that Resend refuses for good fails at once with `PermanentFailure`. A Resend 429 uses `Retry-After` seconds or HTTP date as a native timed deferral without consuming an ordinary retry; a missing or invalid header uses a short timed fallback. `MailerError` keeps the provider response redacted and uses a fixed message in recorded failures.

### Send Better Auth's emails

An application with email and password sign-in declares its auth emails once with `authEmailQueue` from `@shivaedev/email/server/authEmailQueue.ts`, instead of writing the queue, the worker, the copy and the `emails` bridge for identity's mount by hand. The application needs no route of its own for a confirmation: the three confirmation emails link to Better Auth's `/api/auth/verify-email`, which confirms and leads to the page the person came from, or home. A password reset leads to `/reset-password`, and the email about an existing account to `/sign-in`. `paths` names another path for one kind; each path resolves against `PUBLIC_URL`. `window` and `windows` pass through to identity's per-account delivery windows.

```ts
import { authEmailQueue } from "@shivaedev/email/server/authEmailQueue.ts";

export const AuthEmails = authEmailQueue({
	paths: { ResetPassword: "/new-password" },
	windows: { AccountAlreadyExists: "1 hour" },
	copy: {
		ResetPassword: () => ({
			subject: "Reset your Example password",
			lines: ["Use this link to choose a new Example password."],
			action: "Choose a new password",
		}),
	},
	layout: exampleLayout,
});
```

`AuthEmails.registration` is the queue's server module: export it from any application source file as `export const authEmailsRegistration = AuthEmails.registration satisfies AppModule;`, with `AppModule` from `@shivaedev/server/AppModule.ts`, and the generated server module list composes its producer Layer into the web process, its worker Layer into the worker and its queue into the admin Jobs page. A host that builds its module list by hand lists `AuthEmails.registration` in `appModules([...])` from `@shivaedev/server/appModules.ts` like any other registration. The worker still needs a mailer Layer, such as `mailerLayer()` below. `AuthEmails.emails` is an Effect that reads `publicOrigin` from `@shivaedev/environment/publicOrigin.ts` and the queue's `Jobs` service and returns identity's `BetterAuthEmails`: yield it and pass the result as `emails`, as in `betterAuthMount(AppAuth, { emails: yield* AuthEmails.emails })` from `@shivaedev/identity/server/better-auth/mount.ts`. In a deployment, which is any `NODE_ENV` other than `development` or `test`, unset and `staging` included, `PUBLIC_URL` is required and a host without it fails at startup with a configuration error naming it; under `development` or `test` it defaults to `http://127.0.0.1:5173` for Vite development. `authEmailJobs` from `@shivaedev/email/authEmailJobs.ts` holds the queue name `email.auth-emails` and its payload Schema without server code.

Each auth message becomes one job, addressed to the new address for `ConfirmNewAddress` and to the account's address otherwise, with the link kept `Redacted` in the job payload. When the job cannot be queued, the auth request is refused with the code `EMAIL_UNAVAILABLE`. The worker writes the email from the kind's copy like any other and sends it through the `Mailer`. Default English copy covers all five kinds; `copy` replaces a kind's copy with a function that receives the queued message (`to`, `url` and, for `ApproveEmailChange`, `newEmail`) and returns its `subject`, body `lines`, link `action` label and optional `footer`. Kinds without an entry keep the default.

`layout` is the same as [for your own emails](#give-the-email-your-own-look), so pass the one your application has.

### Choose the mailer by environment

`mailerLayer()` from `@shivaedev/email/server/mailerLayer.ts` returns the one mailer Layer every email worker of an application can share. Only under `NODE_ENV=development` or `test` is it the development `Mailer`, which prints each message to the terminal; `pnpm dev` sets `development`. Every other process, including one with no `NODE_ENV` or with `staging`, is a deployment: it requires `EMAIL_FROM` and `PUBLIC_URL` and sends through `resendMailerLayer()`, which requires `RESEND_API_KEY`, and a missing variable fails the worker's startup with a configuration error naming it, so a forgotten setting never prints live links to the log.

### When Resend refuses an email

A failed attempt's log line and the job's failure name Resend's HTTP status and error type, such as `Resend could not deliver the email: 422 validation_error`. Resend's own message can quote the recipient, so it stays redacted.

When Resend answers 400 or 422 with `validation_error`, `missing_required_field` or `invalid_attachment`, the email itself is invalid, such as a malformed recipient. The mailer fails with `PermanentFailure` from `@shivaedev/jobs/server/PermanentFailure.ts`, so the job fails on its first attempt and stays listed as failed. A 429 defers the job to the time Resend gives. Every other failure fails with `MailerError` and keeps its retries: a bad API key, an unverified domain, a server error, a dropped connection, and a 422 about the application's own setup, such as `invalid_from_address`, so held emails go out when the setting is fixed before the retries end. After that the job has failed, and you run it again on the Jobs page.

### Read email in stories

Install `@shivaedev/test-kits` as a development dependency. In a scoped story setup, acquire `inbox()` from `@shivaedev/test-kits/email/adapters/inbox.ts` and provide its `mailerLayer` to the real worker. It uses the Resend SDK against a loopback fake HTTP endpoint.

`nextEmail` waits for the next accepted message, including its `idempotencyKey`; `emails()` reads accepted messages so far. `emailLink(email)` from `@shivaedev/test-kits/email/link.ts` is an Effect that reads the first HTTP link in the message's text and fails with `MissingEmailLink` when there is none. A story can follow that link through the application's HTTP or React boundary. The inbox's `endpoint` exposes the native fake HTTP controls for scripting provider failures.

### Install and limits

```sh
pnpm add @shivaedev/email effect
```

Resend is the only delivery provider and is included as a regular dependency. The jobs package requires PostgreSQL. Delivery uses Resend's idempotency window; the package does not promise permanent exactly-once delivery. Application policy owns expiring links and retaining queued messages.
