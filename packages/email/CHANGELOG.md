# Changelog

## 0.22.13 - 2027-01-02

### Changed

- Update `@shivaedev/identity` from 0.92.2 to 0.93.0.

## 0.22.12 - 2027-01-02

### Changed

- Update `@shivaedev/identity` from 0.92.1 to 0.92.2.

## 0.22.11 - 2027-01-02

### Changed

- Update `@shivaedev/http` from 0.30.0 to 0.30.1.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/jobs` from 0.69.10 to 0.69.11.

## 0.22.10 - 2027-01-02

### Changed

- The ready sign-in mails name your app in their subjects, such as "Reset your Notes password", and the one for a new password says that its link works once, for one hour. Each function in `copy` of `authEmailQueue` also gets the name as `app`. Write your own `ResetPassword` when `resetPasswordTokenExpiresIn` is not one hour.
- Without a mail account, the message names the service that runs the jobs and no longer a worker.

## 0.22.9 - 2027-01-01

### Fixed

- A line break in the `subject` of a letter becomes a space, so an app can name in it what a person typed.
- A long link or address no longer makes a mail wider than the phone in Gmail, and the button keeps its padding in Outlook for Windows.

## 0.22.8 - 2027-01-01

### Changed

- Update `@shivaedev/environment` from 0.5.0 to 0.6.0.
- Update `@shivaedev/http` from 0.29.1 to 0.30.0.
- Update `@shivaedev/identity` from 0.89.1 to 0.90.0.
- Update `@shivaedev/jobs` from 0.69.7 to 0.69.8.

## 0.22.7 - 2027-01-01

### Changed

- Update `@shivaedev/identity` from 0.89.0 to 0.89.1.
- Update `@shivaedev/jobs` from 0.69.6 to 0.69.7.

## 0.22.6 - 2027-01-01

### Changed

- Update `@shivaedev/identity` from 0.88.1 to 0.89.0.
- Update `@shivaedev/jobs` from 0.69.5 to 0.69.6.

## 0.22.5 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.29.0 to 0.29.1.
- Update `@shivaedev/identity` from 0.88.0 to 0.88.1.
- Update `@shivaedev/jobs` from 0.69.4 to 0.69.5.

## 0.22.4 - 2027-01-01

### Changed

- Update `@shivaedev/environment` from 0.4.1 to 0.5.0.
- Update `@shivaedev/identity` from 0.87.1 to 0.88.0.
- Update `@shivaedev/jobs` from 0.69.3 to 0.69.4.

## 0.22.3 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.28.0 to 0.29.0.
- Update `@shivaedev/identity` from 0.87.0 to 0.87.1.

## 0.22.2 - 2027-01-01

### Changed

- Update `@shivaedev/identity` from 0.86.0 to 0.87.0.
- Update `@shivaedev/jobs` from 0.69.2 to 0.69.3.

## 0.22.1 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.27.1 to 0.28.0.
- Update `@shivaedev/identity` from 0.85.1 to 0.86.0.
- Update `@shivaedev/jobs` from 0.69.1 to 0.69.2.

## 0.22.0 - 2026-12-31

### Added

- An app can go online before it has a Resend account. While `RESEND_API_KEY` and `EMAIL_FROM` are both missing or empty, the worker runs, and each mail fails on the Jobs page and says what to set. With only one of them missing, the worker still stops at its start.

## 0.21.0 - 2026-12-31

### Breaking

- `authEmailQueue` no longer takes `paths`. Give your pages the addresses `/reset-password`, `/sign-in` and `/confirm-email`.

## 0.20.3 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.84.0 to 0.84.1.

## 0.20.2 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.83.0 to 0.84.0.
- Update `@shivaedev/jobs` from 0.68.1 to 0.69.0.

## 0.20.1 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.82.0 to 0.83.0.
- Update `@shivaedev/jobs` from 0.68.0 to 0.68.1.

## 0.20.0 - 2026-12-31

### Breaking

- `defineEmailQueue` takes the queue's `name` as before and returns the queue itself as `queue`, in place of the `Jobs` service. Its `registration` stays all the wiring.

## 0.19.14 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.2 to 0.26.3.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.
- Update `@shivaedev/jobs` from 0.67.1 to 0.67.2.

## 0.19.13 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.
- Update `@shivaedev/jobs` from 0.67.0 to 0.67.1.

## 0.19.12 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.1 to 0.80.0.

## 0.19.11 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.

## 0.19.10 - 2026-12-31

### Changed

- Update `@shivaedev/environment` from 0.4.0 to 0.4.1.
- Update `@shivaedev/http` from 0.26.1 to 0.26.2.
- Update `@shivaedev/identity` from 0.78.1 to 0.79.0.
- Update `@shivaedev/jobs` from 0.66.3 to 0.67.0.
- Update `@shivaedev/service` from 0.11.0 to 0.11.1.

## 0.19.9 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.78.0 to 0.78.1.

## 0.19.8 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.77.1 to 0.78.0.

## 0.19.7 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.0 to 0.26.1.
- Update `@shivaedev/identity` from 0.77.0 to 0.77.1.
- Update `@shivaedev/jobs` from 0.66.2 to 0.66.3.

## 0.19.6 - 2026-12-30

### Changed

- Align published dependency requirements with the workspace.

## 0.19.5 - 2026-12-28

### Changed

- Update `@shivaedev/identity` from 0.76.2 to 0.77.0.

## 0.19.4 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.
- Update `@shivaedev/identity` from 0.76.1 to 0.76.2.

## 0.19.3 - 2026-12-26

### Changed

- Update `@shivaedev/identity` from 0.76.0 to 0.76.1.

## 0.19.2 - 2026-12-25

### Changed

- Update `@shivaedev/identity` from 0.75.0 to 0.76.0.
- Update `@shivaedev/jobs` from 0.66.1 to 0.66.2.

## 0.19.1 - 2026-12-25

### Changed

- Update `@shivaedev/identity` from 0.74.0 to 0.75.0.
- Update `@shivaedev/jobs` from 0.66.0 to 0.66.1.

## 0.19.0 - 2026-12-25

### Changed

- The mailer that prints to the terminal no longer writes a redacted log record in a deployment. `mailerLayer` never picks it there.

### Breaking

- `resendMailerLayer()` reads `RESEND_API_KEY` and takes no `Config` for a key of another name. Name the setting `RESEND_API_KEY` and use `mailerLayer(mailLook)`.

## 0.18.1 - 2026-12-25

### Changed

- Update `@shivaedev/identity` from 0.72.4 to 0.73.0.
- Update `@shivaedev/jobs` from 0.64.0 to 0.65.0.

## 0.18.0 - 2026-12-25

### Breaking

- The three confirmation mails of `authEmailQueue` open `/confirm-email` instead of confirming at Better Auth's own address. Add `confirmEmailPage({ frame })` from `@shivaedev/react` to your client modules, where `frame` is a component that takes a `title`, a `description` and `children`. An app that has its own page for these links deletes it, together with its `ApproveEmailChange`, `ConfirmAccount` and `ConfirmNewAddress` entries in `paths`. An app that keeps its own page keeps those entries.

## 0.17.9 - 2026-12-25

### Changed

- Update `@shivaedev/jobs` from 0.63.0 to 0.63.1.

## 0.17.8 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.2 to 0.72.3.

## 0.17.7 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.1 to 0.72.2.

## 0.17.6 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.0 to 0.72.1.

## 0.17.5 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.71.3 to 0.72.0.

## 0.17.4 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.2 to 0.23.0.
- Update `@shivaedev/identity` from 0.71.2 to 0.71.3.
- Update `@shivaedev/jobs` from 0.62.9 to 0.63.0.

## 0.17.3 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.1 to 0.22.2.
- Update `@shivaedev/identity` from 0.71.1 to 0.71.2.
- Update `@shivaedev/jobs` from 0.62.8 to 0.62.9.

## 0.17.2 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.71.0 to 0.71.1.
- Update `@shivaedev/jobs` from 0.62.7 to 0.62.8.

## 0.17.1 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.70.0 to 0.71.0.

## 0.17.0 - 2026-12-24

### Added

- `replyTo` on an email names who gets the answer when somebody presses Reply.
- Every mail of your app, the error and feedback mails included, is one card with your icon, your name, one button and light and dark colours.
- A letter takes a `heading`, and a line can start in bold with `{ bold, rest }`.

### Breaking

- The function given to `defineEmailQueue` returns a letter instead of a finished email: `to`, `subject`, `lines`, `action` with a `label` and a `path`, and optionally `footer` and `replyTo`. Delete your sender, your full links, your escaping and both the text and the HTML version.
- `defineEmailQueue` returns `registration` in place of `producerLayer`, `workerLayer` and `worker`. Export it `satisfies AppModule` from any source file and delete the queue from your module's `queues`, `services` and `workers`. A service of your module that needs the queue's `Jobs` when it is built takes `registration.services`.
- A deployed worker with `mailerLayer()` needs `PUBLIC_URL`, as the web server does, and does not start without it.
- `mailerLayer` takes your app's look: `mailerLayer({ name, icon, light, dark })`, with the path of a PNG icon and six colours for light and for dark. A new app keeps them in `src/server/mailLook.ts`.
- `authEmailQueue` no longer takes a `layout`, and `AuthEmailLayout` and `AuthEmailLayoutParts` are gone. Delete your HTML frame and put its name and colours in the look.

## 0.16.4 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.68.0 to 0.69.0.

## 0.16.3 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.67.1 to 0.68.0.

## 0.16.2 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.0 to 0.22.1.
- Update `@shivaedev/identity` from 0.67.0 to 0.67.1.
- Update `@shivaedev/jobs` from 0.62.5 to 0.62.6.

## 0.16.1 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.66.0 to 0.67.0.

## 0.16.0 - 2026-12-23

### Added

- `emailSender` from `@shivaedev/email/server/emailSender.ts` is the sender of the app's mails, `EMAIL_FROM` with its default for development.

## 0.15.4 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.64.3 to 0.65.0.
- Update `@shivaedev/jobs` from 0.62.3 to 0.62.4.

## 0.15.3 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.64.2 to 0.64.3.
- Update `@shivaedev/jobs` from 0.62.2 to 0.62.3.
- Update `@shivaedev/service` from 0.10.2 to 0.11.0.

## 0.15.2 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.64.1 to 0.64.2.
- Update `@shivaedev/jobs` from 0.62.1 to 0.62.2.

## 0.15.1 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.64.0 to 0.64.1.
- Update `@shivaedev/jobs` from 0.62.0 to 0.62.1.

## 0.15.0 - 2026-12-23

### Breaking

- `defineEmailQueue` takes no `label`, which already did nothing. Delete it.

## 0.14.1 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.63.0 to 0.63.1.

## 0.14.0 - 2026-12-23

### Added

- `authEmailQueue` needs no `paths`. The confirmation emails link to Better Auth's own `/api/auth/verify-email`, which leads to the page the person came from or home, a password reset to `/reset-password`, and the email about an existing account to `/sign-in`. Name in `paths` only what differs, and delete your own confirmation route one release later, because links that are already sent stay valid for an hour.

## 0.13.1 - 2026-12-23

### Changed

- an email is tried ten times over 8 to 17 minutes, as every other job is; before, it was given up after four attempts in about 3 to 7 minutes. The first retry comes after one to two seconds in place of 30 to 60. An email that Resend refuses for good still ends at once with `PermanentFailure`, and a rate limit still waits for as long as Resend asks. An existing queue takes the new limits at its next start, for emails enqueued after it.
- the queue of the account emails is "Email auth emails" on the Jobs page.

## 0.13.0 - 2026-12-22

### Added

- `defineEmailQueue` takes a `label` beside the `name`, which the admin Jobs page shows.

### Changed

- the Jobs page shows the queue of `authEmailQueue` as "Account emails".

## 0.12.6 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.19.0 to 0.20.0.
- Update `@shivaedev/identity` from 0.59.0 to 0.60.0.
- Update `@shivaedev/jobs` from 0.57.0 to 0.58.0.

## 0.12.5 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.58.0 to 0.59.0.

## 0.12.4 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.18.1 to 0.19.0.
- Update `@shivaedev/identity` from 0.57.1 to 0.58.0.
- Update `@shivaedev/jobs` from 0.56.0 to 0.57.0.

## 0.12.3 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.57.0 to 0.57.1.
- Update `@shivaedev/jobs` from 0.55.0 to 0.56.0.

## 0.12.2 - 2026-12-22

### Changed

- Update `@shivaedev/environment` from 0.2.0 to 0.2.1.
- Update `@shivaedev/http` from 0.18.0 to 0.18.1.
- Update `@shivaedev/identity` from 0.56.1 to 0.57.0.
- Update `@shivaedev/jobs` from 0.54.0 to 0.55.0.
- Update `@shivaedev/service` from 0.10.0 to 0.10.1.

## 0.12.1 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.17.0 to 0.18.0.
- Update `@shivaedev/identity` from 0.56.0 to 0.56.1.

## 0.12.0 - 2026-12-21

### Added

- a failed attempt's log line and stored failure name Resend's HTTP status and error type, such as `422 validation_error`. `MailerError` carries the error type as `type`.

### Changed

- `Mailer.send` can now fail with `PermanentFailure` from `@shivaedev/jobs/server/PermanentFailure.ts`, and a Resend refusal of the email itself no longer arrives as `MailerError`: a 400 or 422 with `validation_error`, `missing_required_field` or `invalid_attachment`, such as a malformed recipient, fails its job on the first attempt. A bad API key, an unverified domain, a 422 about the application's own setup such as `invalid_from_address`, a rate limit, a server error and a network failure keep retrying.

## 0.11.15 - 2026-12-16

### Changed

- Update `@shivaedev/identity` from 0.55.7 to 0.55.8.

## 0.11.14 - 2026-12-15

### Changed

- Update `@shivaedev/identity` from 0.55.6 to 0.55.7.

## 0.11.13 - 2026-12-15

### Changed

- Update `@shivaedev/identity` from 0.55.5 to 0.55.6.

## 0.11.12 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.4 to 0.55.5.

## 0.11.11 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.3 to 0.55.4.

## 0.11.10 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.2 to 0.55.3.

## 0.11.9 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.1 to 0.55.2.

## 0.11.8 - 2026-12-13

### Changed

- Update `@shivaedev/http` from 0.16.2 to 0.16.3.
- Update `@shivaedev/identity` from 0.55.0 to 0.55.1.
- Update `@shivaedev/jobs` from 0.53.0 to 0.53.1.

## 0.11.7 - 2026-12-10

### Changed

- Update `@shivaedev/identity` from 0.54.0 to 0.55.0.

## 0.11.6 - 2026-12-09

### Changed

- Update `@shivaedev/http` from 0.16.1 to 0.16.2.
- Update `@shivaedev/identity` from 0.53.1 to 0.54.0.
- Update `@shivaedev/jobs` from 0.52.1 to 0.53.0.

## 0.11.5 - 2026-12-08

### Changed

- Update `@shivaedev/identity` from 0.53.0 to 0.53.1.

## 0.11.4 - 2026-12-08

### Changed

- Update `@shivaedev/environment` from 0.1.0 to 0.2.0.
- Update `@shivaedev/http` from 0.16.0 to 0.16.1.
- Update `@shivaedev/identity` from 0.52.0 to 0.53.0.
- Update `@shivaedev/jobs` from 0.52.0 to 0.52.1.

## 0.11.3 - 2026-12-08

### Changed

- Update `@shivaedev/identity` from 0.51.0 to 0.52.0.

## 0.11.2 - 2026-12-08

### Changed

- Update `@shivaedev/http` from 0.15.0 to 0.16.0.
- Update `@shivaedev/identity` from 0.50.0 to 0.51.0.
- Update `@shivaedev/jobs` from 0.51.0 to 0.52.0.

## 0.11.1 - 2026-12-08

### Changed

- Update `@shivaedev/identity` from 0.49.0 to 0.50.0.
- Update `@shivaedev/jobs` from 0.50.0 to 0.51.0.
- Update `@shivaedev/service` from 0.9.3 to 0.10.0.

## 0.11.0 - 2026-12-08

### Breaking

- `defineEmailQueue` requires its third argument, `{ name }`, and no longer falls back to the `transactional-email` queue name. Migrate by passing the queue name: an application that relied on the default passes `{ name: "transactional-email" }` to keep its existing pg-boss queue.
- an unset `NODE_ENV`, `staging` and every value other than `development` or `test` now count as a deployment. Previously only `production` did. In a deployment `mailerLayer()` sends through Resend and requires `EMAIL_FROM` and `RESEND_API_KEY` instead of printing messages with their live links to stdout, the log mailer writes only the redacted log record, and `authEmailQueue` requires `PUBLIC_URL` instead of defaulting to `http://127.0.0.1:5173`. `pnpm dev` from `@shivaedev/server` already sets `NODE_ENV=development` and Vitest sets `test`. Set `NODE_ENV=development` for local processes that relied on an unset `NODE_ENV` meaning development, and pass `NODE_ENV=test` to a child process a test starts with its own environment (`extendEnv: false`). `NODE_ENV` is now read only from the process environment: a `ConfigProvider` that sets it no longer changes the answer, so a test that simulated a deployment that way provides `ProcessConfigProvider` from `@shivaedev/environment/deployment.ts` instead.
- `isProduction` from `@shivaedev/email/server/isProduction.ts` is removed; yield `isDeployment` from `@shivaedev/environment/deployment.ts`.
- `resendMailerLayer({ apiKey })` → `resendMailerLayer(Config.succeed(apiKey))`. `resendMailerLayer()` still reads `RESEND_API_KEY`; another variable is `resendMailerLayer(Config.Redacted("NAME"))`.

## 0.10.14 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.13.0 to 0.14.0.
- Update `@shivaedev/identity` from 0.47.0 to 0.48.0.
- Update `@shivaedev/jobs` from 0.49.1 to 0.49.2.

## 0.10.13 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.12.0 to 0.13.0.
- Update `@shivaedev/identity` from 0.46.0 to 0.47.0.
- Update `@shivaedev/jobs` from 0.49.0 to 0.49.1.

## 0.10.12 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.10.11 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.45.3 to 0.45.4.
- Update `@shivaedev/jobs` from 0.48.1 to 0.48.2.

## 0.10.10 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.11.0 to 0.12.0.
- Update `@shivaedev/identity` from 0.45.2 to 0.45.3.
- Update `@shivaedev/jobs` from 0.48.0 to 0.48.1.

## 0.10.9 - 2026-12-07

### Fixed

- The development `Mailer.layer`, which `mailerLayer()` returns outside `NODE_ENV=production`, prints each message's sender, recipient, subject, idempotency key and text body through Effect's `Console` instead of the log. Log redaction masked every query value, so confirm and reset links printed by the development mailer could not be opened. Under `NODE_ENV=production` the layer still writes the redacted `Email` log record. An application with its own development log mailer can switch to `mailerLayer()` from `@shivaedev/email/server/mailerLayer.ts`.

## 0.10.8 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.10.0 to 0.10.1.
- Update `@shivaedev/identity` from 0.45.0 to 0.45.1.
- Update `@shivaedev/jobs` from 0.46.2 to 0.47.0.

## 0.10.7 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.9.4 to 0.10.0.
- Update `@shivaedev/identity` from 0.44.5 to 0.45.0.
- Update `@shivaedev/jobs` from 0.46.1 to 0.46.2.

## 0.10.6 - 2026-12-06

### Changed

- Update `@shivaedev/http` from 0.9.3 to 0.9.4.
- Update `@shivaedev/identity` from 0.44.4 to 0.44.5.
- Update `@shivaedev/jobs` from 0.46.0 to 0.46.1.
- Update `@shivaedev/service` from 0.9.2 to 0.9.3.

## 0.10.5 - 2026-11-22

### Changed

- Update `@shivaedev/identity` from 0.44.3 to 0.44.4.

## 0.10.4 - 2026-11-22

### Changed

- Update `@shivaedev/identity` from 0.44.2 to 0.44.3.
- Update `@shivaedev/jobs` from 0.45.1 to 0.46.0.

## 0.10.3 - 2026-11-21

### Changed

- Update `@shivaedev/http` from 0.9.2 to 0.9.3.
- Update `@shivaedev/identity` from 0.44.1 to 0.44.2.
- Update `@shivaedev/jobs` from 0.45.0 to 0.45.1.

## 0.10.2 - 2026-11-21

### Changed

- Update `@shivaedev/jobs` from 0.44.1 to 0.45.0.

## 0.10.1 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.44.0 to 0.44.1.

## 0.10.0 - 2026-11-21

### Added

- `authEmailQueue` takes an optional `layout` that wraps every auth email's HTML in the application's own document. It receives `AuthEmailLayoutParts` (`subject`, `body` as the copy's lines in `<p>` elements, `action` with `href` and `label`, and `footer`, absent when the copy has none), each already escaped for HTML (`&`, `<`, `>` and `"`), and returns the HTML body. The text body is unchanged, and without `layout` the HTML is the same as before. `AuthEmailLayout` and `AuthEmailLayoutParts` are exported from `@shivaedev/email/server/authEmailQueue.ts`.

## 0.9.0 - 2026-11-21

### Breaking

- `authEmailQueue`'s `registration` no longer has `group`, `handlers` or `name`; it carries only its queue, producer services and worker. It needs the `@shivaedev/server` version that ships the third `AppModule` form: an older `AppModule` refuses it in `satisfies AppModule` and `appModules([...])`. Code that read `registration.name` reads `authEmailJobs.name` from `@shivaedev/email/authEmailJobs.ts`, which holds the same value.

## 0.8.6 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.41.0 to 0.42.0.

## 0.8.5 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.40.0 to 0.41.0.

## 0.8.4 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.39.0 to 0.40.0.
- Update `@shivaedev/jobs` from 0.44.0 to 0.44.1.

## 0.8.3 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.38.3 to 0.39.0.

## 0.8.2 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.38.2 to 0.38.3.

## 0.8.1 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.38.1 to 0.38.2.

## 0.8.0 - 2026-11-21

### Added

- `authEmailQueue({ paths, copy?, window?, windows? })` from `server/authEmailQueue.ts` declares an application's Better Auth emails once. It returns identity's `emails` mount option and a `registration` that the application exports `satisfies AppModule`, so the generated module list composes the queue's producer, worker and admin entry. Each message is queued as one job on `email.auth-emails` with its link redacted, a failed enqueue refuses the auth request with `EMAIL_UNAVAILABLE`, and the worker renders default English copy for all five kinds, or the application's `copy` for a kind, as text and escaped HTML. Links resolve against `PUBLIC_URL`, which a production host (`NODE_ENV=production`) requires at startup and development defaults to `http://127.0.0.1:5173`. An application that wrote this glue by hand deletes its routes, `deliver`, queue schema, renderer and registration lines and passes the paths instead; auth emails still pending on its own queue at deploy are not sent, and people request them again.
- `authEmailJobs` from `authEmailJobs.ts` holds the queue name and payload Schema for client code such as the admin Jobs page.
- `mailerLayer()` from `server/mailerLayer.ts` returns one mailer Layer for every email worker: Resend in production, where it requires `EMAIL_FROM` and `RESEND_API_KEY`, and the development log `Mailer` otherwise.
- `@shivaedev/identity` is an optional peer, needed only by `authEmailQueue`.

## 0.7.16 - 2026-11-21

### Changed

- Update `@shivaedev/jobs` from 0.43.2 to 0.44.0.

## 0.7.15 - 2026-11-20

### Changed

- Update `@shivaedev/http` from 0.9.1 to 0.9.2.
- Update `@shivaedev/jobs` from 0.43.1 to 0.43.2.

## 0.7.14 - 2026-11-20

### Changed

- Update `@shivaedev/http` from 0.9.0 to 0.9.1.
- Update `@shivaedev/jobs` from 0.43.0 to 0.43.1.

## 0.7.13 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.7.12 - 2026-11-19

### Changed

- Update `@shivaedev/jobs` from 0.42.4 to 0.42.5.

## 0.7.11 - 2026-11-18

### Changed

- Update `@shivaedev/jobs` from 0.42.3 to 0.42.4.

## 0.7.10 - 2026-11-18

### Changed

- Update `@shivaedev/jobs` from 0.42.2 to 0.42.3.

## 0.7.9 - 2026-11-11

### Changed

- Update `@shivaedev/http` from 0.8.1 to 0.8.2.
- Update `@shivaedev/jobs` from 0.42.1 to 0.42.2.
- Update `@shivaedev/service` from 0.9.0 to 0.9.1.

## 0.7.8 - 2026-11-08

### Changed

- Update `@shivaedev/jobs` from 0.42.0 to 0.42.1.

## 0.7.7 - 2026-11-08

### Changed

- Update `@shivaedev/jobs` from 0.41.4 to 0.42.0.
- Update `@shivaedev/service` from 0.8.2 to 0.9.0.

## 0.7.6 - 2026-11-07

### Changed

- Update `@shivaedev/jobs` from 0.41.3 to 0.41.4.

## 0.7.5 - 2026-11-07

### Changed

- Update `@shivaedev/jobs` from 0.41.2 to 0.41.3.
- Update `@shivaedev/service` from 0.8.1 to 0.8.2.

## 0.7.4 - 2026-11-07

### Changed

- Update `@shivaedev/http` from 0.8.0 to 0.8.1.
- Update `@shivaedev/jobs` from 0.41.1 to 0.41.2.
- Update `@shivaedev/service` from 0.8.0 to 0.8.1.

## 0.7.3 - 2026-11-07

### Changed

- Update `@shivaedev/jobs` from 0.41.0 to 0.41.1.

## 0.7.2 - 2026-11-06

### Changed

- Update `@shivaedev/jobs` from 0.40.1 to 0.41.0.

## 0.7.1 - 2026-11-06

### Changed

- Update `@shivaedev/jobs` from 0.40.0 to 0.40.1.

## 0.7.0 - 2026-11-05

### Changed

- Trace development sends as `Mailer.send`, with the operation beside its service declaration and no dependencies stored in initializer state.

### Breaking

- Import `Mailer` from `@shivaedev/email/server/log-mailer/service.ts` instead of `@shivaedev/email/server/Mailer.ts`, and replace `logMailerLayer` with `Mailer.layer`. Each mailer still needs only one Layer to provide.

## 0.6.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.5.0 - 2026-11-05

### Breaking

- Import development mail rendering from `server/log-mailer/send.ts` instead of `server/internal/log-mailer/send.ts`.

## 0.4.4 - 2026-11-05

### Changed

- Update `@shivaedev/http` from 0.6.1 to 0.7.0.
- Update `@shivaedev/jobs` from 0.37.0 to 0.37.1.

## 0.4.3 - 2026-11-04

### Changed

- Update `@shivaedev/jobs` from 0.36.0 to 0.37.0.

## 0.4.2 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.4.1 - 2026-11-04

### Changed

- Update `@shivaedev/jobs` from 0.35.0 to 0.35.1.

## 0.4.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.3.2 - 2026-11-04

### Changed

- Update `@shivaedev/jobs` from 0.33.0 to 0.34.0.
- Update `@shivaedev/service` from 0.6.1 to 0.6.2.

## 0.3.1 - 2026-11-03

### Changed

- Update `@shivaedev/jobs` from 0.32.0 to 0.33.0.

## 0.3.0 - 2026-11-03

### Breaking

- Move `inbox`, `emailLink` and `ReceivedEmail` from `@shivaedev/email/server/testing/adapters/inbox.ts` to `@shivaedev/test-kits/email/adapters/inbox.ts`. Add test-kits as a development dependency. Email no longer has a test-story peer dependency.

## 0.2.0 - 2026-11-03

### Breaking

- Queue definitions returned by `defineEmailQueue` expose jobs-owned queue and worker options. Import `QueueOptions` from `@shivaedev/jobs/server/queueOptions.ts` and `WorkerOptions` from `@shivaedev/jobs/server/workerOptions.ts` for explicit annotations.

## 0.1.2 - 2026-11-02

### Changed

- Update `@shivaedev/jobs` from 0.29.2 to 0.30.0.
- Update `@shivaedev/test-story` from 0.33.0 to 0.34.0.

## 0.1.1 - 2026-11-02

### Changed

- Update `@shivaedev/http` from 0.3.1 to 0.4.0.
- Update `@shivaedev/jobs` from 0.29.1 to 0.29.2.
- Update `@shivaedev/service` from 0.6.0 to 0.6.1.
- Update `@shivaedev/test-story` from 0.32.0 to 0.33.0.

## 0.1.0 - 2026-11-01

### Added

- Send transactional email through a Resend-backed Mailer or development log, with typed message queues, job-id idempotency, backoff and provider-timed rate-limit retries.
- Read delivered messages and one-time links through a fake Resend inbox in stories.
- Include the email package in Platform for applications, including the starter's queued authentication emails.
