import { Effect, Record, Redacted } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { AuthEmail, BetterAuthEmails } from "@shivaedev/identity/server/better-auth/emails.ts";
import { type AuthEmailJob, authEmailJobs } from "#authEmailJobs.ts";
import { type AuthEmailCopies, type AuthEmailKind, defaultAuthEmailCopy } from "#server/authEmailCopy.ts";
import { defineEmailQueue } from "#server/defineEmailQueue.ts";
import type { EmailLayout, Letter } from "#server/letter.ts";

export interface AuthEmailQueueOptions extends Pick<BetterAuthEmails, "window" | "windows"> {
	readonly copy?: Partial<AuthEmailCopies>;
	readonly layout?: EmailLayout;
	readonly paths?: Readonly<Partial<Record<AuthEmailKind, string>>>;
}

// Better Auth confirms at its own route and goes on to the page that the person came from, or home.
const CONFIRMS = "/api/auth/verify-email?callbackURL=/";
const defaultPaths: Readonly<Record<AuthEmailKind, string>> = {
	AccountAlreadyExists: "/sign-in",
	ApproveEmailChange: CONFIRMS,
	ConfirmAccount: CONFIRMS,
	ConfirmNewAddress: CONFIRMS,
	ResetPassword: "/reset-password",
};

export function authEmailQueue({ copy, layout, paths, ...windows }: AuthEmailQueueOptions = {}) {
	const copies: AuthEmailCopies = { ...defaultAuthEmailCopy, ...copy };
	const queue = defineEmailQueue(authEmailJobs.schema, (message) => Effect.succeed(letter(message, copies)), { layout, name: authEmailJobs.name });
	const emails = Effect.gen(function* () {
		const { origin } = yield* publicOrigin;
		const jobs = yield* queue.Jobs;
		return {
			...windows,
			deliver: (message) =>
				jobs.enqueue(queue.queue, job(message)).pipe(
					Effect.asVoid,
					Effect.mapError(() => ({ code: "EMAIL_UNAVAILABLE", message: "Could not queue the authentication email" })),
				),
			routes: Record.map({ ...defaultPaths, ...paths }, (path) => new URL(path, origin).href),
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
		case "AccountAlreadyExists":
		case "ConfirmAccount":
		case "ResetPassword":
			return { kind: message._tag, to: message.user.email, url: message.url };
	}
}

function copyFor<TKind extends AuthEmailKind>(copies: AuthEmailCopies, kind: TKind, message: AuthEmailJob & { readonly kind: TKind }) {
	return copies[kind](message);
}

function letter(message: AuthEmailJob, copies: AuthEmailCopies): Letter {
	const { action, ...copy } = copyFor(copies, message.kind, message);
	return { ...copy, action: { label: action, path: Redacted.value(message.url) }, to: message.to };
}
