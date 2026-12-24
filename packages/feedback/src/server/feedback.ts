import { Effect } from "effect";
import type { RoleTables } from "@shivaedev/identity/server/better-auth/define.ts";
import { Feedback } from "#Feedback.ts";
import { Inbox } from "#Inbox.ts";
import { FeedbackEntries } from "#server/entries.ts";
import { feedbackMail } from "#server/feedbackMail.ts";
import { feedbackTable } from "#server/feedbackTable.ts";
import { FeedbackJobs, MailFeedback } from "#server/mailQueue.ts";

export function feedback(auth: RoleTables<string>) {
	return {
		admin: [Inbox],
		migrations: { components: [feedbackTable(auth)], loader: Effect.succeed([]) },
		module: Feedback,
		ports: FeedbackJobs.layer({ jobs: [MailFeedback] }),
		queues: [MailFeedback],
		services: FeedbackEntries.layer,
		workers: feedbackMail(auth),
	};
}
