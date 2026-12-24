import { Effect } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { receivesNoMail } from "@shivaedev/identity/receivesNoMail.ts";
import { countAttempt, rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { Sent } from "#feedbackEntry.ts";
import { feedbackKeys } from "#feedbackKeys.ts";
import { feedbackWire } from "#generated/Feedback.ts";
import { keepEntry } from "#server/entries.ts";
import { FeedbackJobs, MailFeedback } from "#server/mailQueue.ts";

// New accounts cost nothing, and mail to the owner uses up what the app may send, its sign-in mails included.
const mayMail = countAttempt({ key: "feedback-mail", per: 20, window: "1 hour" }).pipe(
	Effect.as(true),
	Effect.catchTag("TooManyRequests", () => Effect.succeed(false)),
);

const Send = command("send", {
	guests: true,
	invalidates: () => [feedbackKeys.list],
	payload: Sent,
	*run(sent) {
		const { email, id } = yield* SessionUser;
		yield* rateLimit({ key: `feedback:${id}`, per: 5, window: "1 hour" }).pipe(
			Effect.catchTag("TooManyRequests", () => new TooManyRequests({ message: "You have sent a lot of feedback this hour. Try again later." })),
		);
		yield* transact(
			Effect.gen(function* () {
				const { id: kept } = yield* keepEntry(sent);
				// Nobody could write back, and strangers who try the app must not fill the owner's mailbox.
				if (!receivesNoMail(email) && (yield* mayMail)) {
					yield* (yield* FeedbackJobs).enqueue(MailFeedback, { id: kept });
				}
			}),
		);
	},
});

export const Feedback = defineModule({ middleware: AuthenticatedUser, name: "feedback", operations: [Send], wire: feedbackWire });
