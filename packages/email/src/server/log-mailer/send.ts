import { Console, Effect } from "effect";
import { isDeployment } from "@shivaedev/environment/deployment.ts";
import type { RetryAt } from "@shivaedev/jobs/server/definition.ts";
import type { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import type { Email } from "#Email.ts";
import type { MailerError } from "#server/MailerError.ts";

function written(email: Email, idempotencyKey: string): string {
	return [`Email to ${email.to} from ${email.from} (idempotency key ${idempotencyKey})`, `Subject: ${email.subject}`, "", email.text].join("\n");
}

// Log redaction masks every query value, so a one-time link in a log record cannot be opened.
// The development terminal shows the message whole; a deployment keeps the redacted log record.
export const send = Effect.fn("Mailer.send")(function* (
	email: Email,
	idempotencyKey: string,
): Effect.fn.Return<void, MailerError | PermanentFailure | RetryAt> {
	if (yield* Effect.orDie(isDeployment)) {
		yield* Effect.logInfo("Email", { ...email, idempotencyKey });
		return;
	}
	yield* Console.log(written(email, idempotencyKey));
});
