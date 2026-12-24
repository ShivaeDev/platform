import { Effect, Option } from "effect";
import { ReadErrors } from "@shivaedev/admin/permissions.ts";
import { emailSender } from "@shivaedev/email/server/emailSender.ts";
import { Mailer } from "@shivaedev/email/server/log-mailer/service.ts";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { RoleTables } from "@shivaedev/identity/server/better-auth/define.ts";
import { permissionHolders } from "@shivaedev/identity/server/better-auth/permissionHolders.ts";
import type { FeedbackEntry } from "#feedbackEntry.ts";
import { FeedbackEntries } from "#server/entries.ts";
import { FeedbackJobs, MailFeedback } from "#server/mailQueue.ts";

function escaped(text: string) {
	return text.replaceAll(/[&<>"]/gu, (character) => `&#${character.charCodeAt(0)};`);
}

function letter({ fromEmail, fromName, path, text }: FeedbackEntry, origin: string) {
	const author = `${fromName} <${fromEmail}> wrote:`;
	const where = `Sent from the page ${path} of ${new URL(origin).host}.`;
	const inbox = `${origin}/admin/feedback`;
	return {
		html: `<p>${escaped(author)}</p>\n<p style="white-space: pre-wrap">${escaped(text)}</p>\n<p>${escaped(where)} <a href="${escaped(inbox)}">Open the inbox</a></p>`,
		subject: `Feedback from ${fromName}`,
		text: [author, "", text, "", where, `Open the inbox: ${inbox}`].join("\n"),
	};
}

const mailEntry = Effect.fnUntraced(function* (auth: RoleTables<string>, id: string, jobId: string) {
	const mailer = yield* Effect.serviceOption(Mailer);
	const entry = yield* (yield* FeedbackEntries).findOne({ where: { id } });
	if (Option.isNone(mailer) || Option.isNone(entry)) {
		return;
	}
	const message = { from: yield* emailSender, ...letter(entry.value, (yield* publicOrigin).origin) };
	const [sent, refused] = yield* Effect.partition(yield* permissionHolders(auth, ReadErrors), (reader) =>
		mailer.value.send({ ...message, to: reader.email }, `${jobId}-${reader.id}`),
	);
	// One refused address must not send the same words to everybody else again.
	if (sent.length === 0) {
		yield* Effect.forEach(refused, Effect.fail);
	}
});

export function feedbackMail(auth: RoleTables<string>) {
	return FeedbackJobs.layer({ jobs: [MailFeedback.handle((job, { id }) => mailEntry(auth, job.id, id))] });
}
