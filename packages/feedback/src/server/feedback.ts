import { Effect } from "effect";
import type { RoleTables } from "@shivaedev/identity/server/better-auth/define.ts";
import { Feedback } from "#Feedback.ts";
import { Inbox } from "#Inbox.ts";
import { FeedbackEntries } from "#server/entries.ts";
import { feedbackMail } from "#server/feedbackMail.ts";
import { feedbackTable } from "#server/feedbackTable.ts";

export function feedback(auth: RoleTables<string>) {
	return {
		admin: [Inbox],
		jobs: [feedbackMail(auth)],
		migrations: { components: [feedbackTable(auth)], loader: Effect.succeed([]) },
		module: Feedback,
		services: FeedbackEntries.layer,
	};
}
