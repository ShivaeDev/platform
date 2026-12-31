import { Effect, Option } from "effect";
import { ReadErrors } from "@shivaedev/admin/permissions.ts";
import { writeEmail } from "@shivaedev/email/server/letter.ts";
import { Mailer } from "@shivaedev/email/server/log-mailer/service.ts";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { RoleTables } from "@shivaedev/identity/server/better-auth/define.ts";
import { permissionHolders } from "@shivaedev/identity/server/better-auth/permissionHolders.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import type { FeedbackEntry } from "#feedbackEntry.ts";
import { FeedbackEntries } from "#server/entries.ts";
import { MailFeedback } from "#server/MailFeedback.ts";

function letter({ fromEmail, fromName, path, text }: FeedbackEntry, origin: string) {
	return {
		action: { label: "Open the inbox", path: "/admin/feedback" },
		footer: `Sent from the page ${path} of ${new URL(origin).host}. Answer this mail to write to ${fromName}.`,
		lines: [{ bold: fromName, rest: " wrote:" }, text],
		replyTo: fromEmail,
		subject: `Feedback from ${fromName}`,
	};
}

const mailEntry = Effect.fnUntraced(function* (auth: RoleTables<string>, id: string, jobId: string) {
	const mailer = yield* Effect.serviceOption(Mailer);
	const entry = yield* (yield* FeedbackEntries).findOne({ where: { id, userId: anyone } });
	if (Option.isNone(mailer) || Option.isNone(entry)) {
		return;
	}
	const message = letter(entry.value, (yield* publicOrigin).origin);
	const [sent, refused] = yield* Effect.partition(yield* permissionHolders(auth, ReadErrors), (reader) =>
		Effect.flatMap(writeEmail({ ...message, to: reader.email }), (email) => mailer.value.send(email, `${jobId}-${reader.id}`)),
	);
	// One refused address must not send the same words to everybody else again.
	if (sent.length === 0) {
		yield* Effect.forEach(refused, Effect.fail);
	}
});

export function feedbackMail(auth: RoleTables<string>) {
	return MailFeedback.handle((job, { id }) => mailEntry(auth, job.id, id));
}
