import { Effect, Record, Redacted } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { AuthEmail, BetterAuthEmails, LinkEmail } from "@shivaedev/identity/server/better-auth/emails.ts";
import { type AuthEmailJob, authEmailJobs } from "#authEmailJobs.ts";
import { type AuthEmailCopies, type AuthEmailKind, defaultAuthEmailCopy, type MailedApp } from "#server/authEmailCopy.ts";
import { defineEmailQueue } from "#server/defineEmailQueue.ts";
import type { Letter } from "#server/letter.ts";
import { MailLook } from "#server/MailLook.ts";

export interface AuthEmailQueueOptions extends Pick<BetterAuthEmails, "window" | "windows"> {
	readonly copy?: Partial<AuthEmailCopies>;
}

// The ready pages of `react` and `account` have these addresses.
const CONFIRMS = "/confirm-email";
const paths: Readonly<Record<LinkEmail["_tag"], string>> = {
	AccountAlreadyExists: "/sign-in",
	ApproveEmailChange: `${CONFIRMS}?step=approve`,
	ConfirmAccount: CONFIRMS,
	ConfirmNewAddress: CONFIRMS,
	ResetPassword: "/reset-password",
};

export function authEmailQueue({ copy, ...windows }: AuthEmailQueueOptions = {}) {
	const copies: AuthEmailCopies = { ...defaultAuthEmailCopy, ...copy };
	const queue = defineEmailQueue(
		authEmailJobs.schema,
		Effect.fnUntraced(function* (message) {
			const { origin } = yield* publicOrigin;
			const { name } = yield* MailLook;
			return letter(message, copies, { name, site: new URL(origin).host });
		}),
		{ name: authEmailJobs.name },
	);
	const emails = Effect.gen(function* () {
		const { origin } = yield* publicOrigin;
		const client = yield* queue.queue;
		return {
			...windows,
			deliver: (message) =>
				queue.enqueue(job(message)).pipe(
					Effect.provideService(queue.queue, client),
					Effect.asVoid,
					Effect.tapError((cause) => Effect.logError("The queue refused a mail for signing in", cause)),
					Effect.mapError(() => ({ code: "EMAIL_UNAVAILABLE", message: "Could not queue the authentication email" })),
				),
			routes: Record.map(paths, (path) => new URL(path, origin).href),
		} satisfies BetterAuthEmails;
	});
	return { emails, registration: queue.registration };
}

function job(message: AuthEmail): AuthEmailJob {
	switch (message._tag) {
		case "ApproveEmailChange":
			return { kind: message._tag, newEmail: message.newEmail, to: message.user.email, url: message.url };
		case "ConfirmNewAddress":
			return { kind: message._tag, to: message.newEmail, url: message.url };
		case "SignInCode":
			return { code: message.code, kind: message._tag, to: message.user.email };
		case "AccountAlreadyExists":
		case "ConfirmAccount":
		case "MoreCodes":
		case "ResetPassword":
			return { kind: message._tag, to: message.user.email, url: message.url };
	}
}

function copyFor<TKind extends Exclude<AuthEmailKind, "SignInCode">>(
	copies: AuthEmailCopies,
	kind: TKind,
	message: AuthEmailJob & { readonly kind: TKind },
	app: MailedApp,
) {
	return copies[kind](message, app);
}

function letter(message: AuthEmailJob, copies: AuthEmailCopies, app: MailedApp): Letter {
	if (message.kind === "SignInCode") {
		return { ...copies.SignInCode(message, app), code: Redacted.value(message.code), to: message.to };
	}
	const { action, ...copy } = copyFor(copies, message.kind, message, app);
	return { ...copy, action: { label: action, path: Redacted.value(message.url) }, to: message.to };
}
