import { Config, DateTime, Effect, Layer, Redacted, Schema } from "effect";
import { type ErrorResponse, Resend } from "resend";
import { parseRetryAfter } from "@shivaedev/http/parseRetryAfter.ts";
import { RetryAt } from "@shivaedev/jobs/server/definition.ts";
import { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import type { Email } from "#Email.ts";
import { Mailer } from "#server/log-mailer/service.ts";
import { MailerError } from "#server/MailerError.ts";

export function resendMailerLayer(config: Config.Config<Redacted.Redacted<string>> = Config.Redacted("RESEND_API_KEY")) {
	return Layer.effect(
		Mailer,
		Effect.gen(function* () {
			const apiKey = yield* config;
			const resend = new Resend(Redacted.value(apiKey));
			return { send: sendEmail(resend) };
		}),
	);
}

// Resend answers 422 when the message itself is invalid. Its other refusals, such as a bad key or an unverified domain, can be put right.
const MESSAGE_REFUSED = 422;
const isStatus = Schema.is(Schema.Int);
const isErrorType = Schema.is(Schema.String.check(Schema.isPattern(/^[a-z_]+$/u)));

// Resend's message can quote the recipient, so only its status and error type are read into the open.
function answerOf({ name, statusCode }: ErrorResponse) {
	return { ...(isStatus(statusCode) ? { status: statusCode } : {}), ...(isErrorType(name) ? { type: name } : {}) };
}

function sendEmail(resend: Resend) {
	return (email: Email, idempotencyKey: string) =>
		Effect.gen(function* () {
			const response = yield* Effect.tryPromise({
				catch: (original) => new MailerError({ original: Redacted.make(original) }),
				try: (signal) => {
					const request = { idempotencyKey, signal };
					return resend.emails.send(email, request);
				},
			});
			if (response.error === null) {
				return;
			}
			if (response.error.statusCode === 429) {
				const now = yield* DateTime.now;
				return yield* new RetryAt({
					at: parseRetryAfter(response.headers?.["retry-after"], now) ?? DateTime.add(now, { seconds: 1 }),
					reason: "Resend rate limit",
				});
			}
			const error = new MailerError({ original: Redacted.make(response.error), ...answerOf(response.error) });
			if (error.status === MESSAGE_REFUSED) {
				return yield* new PermanentFailure({ reason: error.message });
			}
			return yield* error;
		});
}
