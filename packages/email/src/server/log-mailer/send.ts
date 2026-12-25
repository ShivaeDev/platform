import { Console, Effect } from "effect";
import type { RetryAt } from "@shivaedev/jobs/server/definition.ts";
import type { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import type { Email } from "#Email.ts";
import type { MailerError } from "#server/MailerError.ts";

function written(email: Email, idempotencyKey: string): string {
	return [`Email to ${email.to} from ${email.from} (idempotency key ${idempotencyKey})`, `Subject: ${email.subject}`, "", email.text].join("\n");
}

// Log redaction masks every query value, so a developer could not open a one-time link from a log record.
export const send = Effect.fn("Mailer.send")(function* (
	email: Email,
	idempotencyKey: string,
): Effect.fn.Return<void, MailerError | PermanentFailure | RetryAt> {
	yield* Console.log(written(email, idempotencyKey));
});
