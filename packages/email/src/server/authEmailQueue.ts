import { Effect, Record, Redacted } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { AuthEmail, BetterAuthEmails } from "@shivaedev/identity/server/better-auth/emails.ts";
import { type AuthEmailJob, authEmailJobs } from "#authEmailJobs.ts";
import { type AuthEmailCopies, type AuthEmailKind, defaultAuthEmailCopy } from "#server/authEmailCopy.ts";
import { defineEmailQueue } from "#server/defineEmailQueue.ts";
import type { Letter } from "#server/letter.ts";
import { MailLook } from "#server/MailLook.ts";

export interface AuthEmailQueueOptions extends Pick<BetterAuthEmails, "window" | "windows"> {
	readonly copy?: Partial<AuthEmailCopies>;
}

// The ready pages of `react` and `account` have these addresses.
const CONFIRMS = "/confirm-email";
const paths: Readonly<Record<AuthEmailKind, string>> = {
	AccountAlreadyExists: "/sign-in",
	ApproveEmailChange: `${CONFIRMS}?step=approve`,
	ConfirmAccount: CONFIRMS,
	ConfirmNewAddress: CONFIRMS,
	ResetPassword: "/reset-password",
};

export function authEmailQueue({ copy, ...windows }: AuthEmailQueueOptions = {}) {
	const copies: AuthEmailCopies = { ...defaultAuthEmailCopy, ...copy };
	const queue = defineEmailQueue(authEmailJobs.schema, (message) => Effect.map(MailLook, ({ name: app }) => letter({ ...message, app }, copies)), {
		name: authEmailJobs.name,
	});
	const emails = Effect.gen(function* () {
		const { origin } = yield* publicOrigin;
		const client = yield* queue.queue;
		return {
			...windows,
			deliver: (message) =>
				queue.enqueue(job(message)).pipe(
					Effect.provideService(queue.queue, client),
					Effect.asVoid,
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
		case "AccountAlreadyExists":
		case "ConfirmAccount":
		case "ResetPassword":
			return { kind: message._tag, to: message.user.email, url: message.url };
	}
}

type Told = AuthEmailJob & { readonly app: string };

function copyFor<TKind extends AuthEmailKind>(copies: AuthEmailCopies, kind: TKind, message: Told & { readonly kind: TKind }) {
	return copies[kind](message);
}

function letter(message: Told, copies: AuthEmailCopies): Letter {
	const { action, ...copy } = copyFor(copies, message.kind, message);
	return { ...copy, action: { label: action, path: Redacted.value(message.url) }, to: message.to };
}
