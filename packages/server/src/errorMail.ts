import { Array as Arr, Config, Context, Effect, Option, Schema } from "effect";
import { ReadErrors } from "@shivaedev/admin/permissions.ts";
import { markMailed, unmailedErrors } from "@shivaedev/admin/server/appErrors.ts";
import type { Mailer } from "@shivaedev/email/server/log-mailer/service.ts";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { permissionHolders } from "@shivaedev/identity/server/better-auth/permissionHolders.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import type { RoleAuth } from "#AppDescription.ts";

const DELAY_SECONDS = 300;
export const MailNewErrors = defineQueue({ key: [], name: "mail-new-errors", queue: { policy: "stately" }, schema: Schema.Struct({}) });
const ErrorJobs = makePgBoss("@shivaedev/server/ErrorJobs");

// Looked up by its key: an app without mail has no email package to load the service from.
const MAILER = "@shivaedev/email/Mailer";
const sender = Config.String("EMAIL_FROM").pipe(Config.withDefault("Errors <onboarding@resend.dev>"));

function escaped(text: string) {
	return text.replaceAll(/[&<>"]/gu, (character) => `&#${character.charCodeAt(0)};`);
}

function news(origin: string, errors: Arr.NonEmptyReadonlyArray<{ readonly place: string | null; readonly what: string }>) {
	const lines = Arr.dedupe(errors.map(({ place, what }) => (place === null ? what : `${what} (${place})`)));
	const { host } = new URL(origin);
	const page = `${origin}/admin/errors`;
	const opening = `Something failed in ${host} that was not known before:`;
	return {
		html: `<p>${escaped(opening)}</p>\n<ul>${lines.map((line) => `<li>${escaped(line)}</li>`).join("")}</ul>\n<p><a href="${escaped(page)}">Open the Errors page</a></p>`,
		subject: errors.length === 1 ? `New error in ${host}` : `${errors.length} new errors in ${host}`,
		text: [opening, "", ...lines.map((line) => `- ${line}`), "", `Open the Errors page: ${page}`].join("\n"),
	};
}

const mailNewErrors = Effect.fnUntraced(function* (auth: RoleAuth, jobId: string) {
	const mailer = yield* Effect.serviceOption(Context.Service<(typeof Mailer)["Service"]>(MAILER));
	const errors = yield* unmailedErrors;
	if (Option.isNone(mailer) || !Arr.isReadonlyArrayNonEmpty(errors)) {
		return;
	}
	const message = { from: yield* sender, ...news((yield* publicOrigin).origin, errors) };
	const [sent, refused] = yield* Effect.partition(yield* permissionHolders(auth, ReadErrors), ({ email, id }) =>
		mailer.value.send({ ...message, to: email }, `${jobId}-${id}`),
	);
	if (sent.length === 0) {
		yield* Effect.forEach(refused, Effect.fail);
		return;
	}
	// One refused address must not send the same news to everybody else again.
	yield* markMailed(errors.map(({ id }) => id));
	yield* Effect.forEach(refused, (error) => Effect.logError("A mail about new errors was not sent", error));
});

export const queueErrorMail = Effect.flatMap(ErrorJobs, (jobs) => jobs.enqueue(MailNewErrors, {}, { startAfter: DELAY_SECONDS }));
export const errorMailQueue = ErrorJobs.layer({ jobs: [MailNewErrors] });

export function errorMail(auth: RoleAuth) {
	return ErrorJobs.layer({ jobs: [MailNewErrors.handle((_, { id }) => mailNewErrors(auth, id))] });
}
