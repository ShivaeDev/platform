import { Array as Arr, Effect, Option } from "effect";
import { ReadErrors } from "@shivaedev/admin/permissions.ts";
import { markMailed, unmailedErrors } from "@shivaedev/admin/server/appErrors.ts";
import { writeEmail } from "@shivaedev/email/server/letter.ts";
import { Mailer } from "@shivaedev/email/server/log-mailer/service.ts";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { permissionHolders } from "@shivaedev/identity/server/better-auth/permissionHolders.ts";
import type { RoleAuth } from "#AppDescription.ts";
import { ErrorJobs, MailNewErrors } from "#errorMailQueue.ts";

function news(origin: string, errors: Arr.NonEmptyReadonlyArray<{ readonly place: string | null; readonly what: string }>) {
	const lines = Arr.dedupe(errors.map(({ place, what }) => (place === null ? what : `${place}: ${what}`)));
	const { host } = new URL(origin);
	return {
		action: { label: "Open the Errors page", path: "/admin/errors" },
		lines: [`Something failed in ${host} that is new or had been quiet for a week:`, lines.map((line) => `- ${line}`).join("\n")],
		subject: errors.length === 1 ? `New error in ${host}` : `${errors.length} new errors in ${host}`,
	};
}

const mailNewErrors = Effect.fnUntraced(function* (auth: RoleAuth, jobId: string) {
	const mailer = yield* Effect.serviceOption(Mailer);
	const errors = yield* unmailedErrors;
	if (Option.isNone(mailer) || !Arr.isReadonlyArrayNonEmpty(errors)) {
		return;
	}
	const message = news((yield* publicOrigin).origin, errors);
	const [sent, refused] = yield* Effect.partition(yield* permissionHolders(auth, ReadErrors), ({ email, id }) =>
		Effect.flatMap(writeEmail({ ...message, to: email }), (mail) => mailer.value.send(mail, `${jobId}-${id}`)),
	);
	if (sent.length === 0) {
		yield* Effect.forEach(refused, Effect.fail);
		return;
	}
	// One refused address must not send the same news to everybody else again.
	yield* markMailed(errors.map(({ id }) => id));
});

export function errorMail(auth: RoleAuth) {
	return ErrorJobs.layer({ jobs: [MailNewErrors.handle((_, { id }) => mailNewErrors(auth, id))] });
}
