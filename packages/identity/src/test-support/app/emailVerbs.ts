import { type Duration, Effect, Redacted } from "effect";
import * as TestClock from "effect/testing/TestClock";
import type { LinkEmail } from "#server/better-auth/emails.ts";
import { answerWords } from "#test/app/answerWords.ts";
import { type Caller, type Callers, stored } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

type Kind = LinkEmail["_tag"];

interface EmailRequest {
	readonly newAddress?: string;
	readonly on?: "the second server";
	readonly returnTo?: string;
}

function readable(message: LinkEmail) {
	const { origin, pathname, searchParams } = new URL(Redacted.value(message.url));
	const { "callbackURL": afterLink, returnTo = afterLink, token, ...query } = Object.fromEntries(searchParams);
	return {
		kind: message._tag,
		page: `${origin}${pathname}`,
		query,
		returnTo,
		to: message.user.email,
		...("newEmail" in message ? { newAddress: message.newEmail } : {}),
		...("token" in message ? { carriesItsToken: token === Redacted.value(message.token) } : {}),
	};
}

export function emailVerbs({ auth, headersOf, host, state }: Callers) {
	const { messages } = state.mail;
	const page = { from: "the app" };
	function latest(kind: Kind) {
		const message = messages.findLast(({ _tag }) => _tag === kind);
		return message === undefined ? Effect.die(`No ${kind} email arrived`) : Effect.succeed(message);
	}
	// What the app's page does with a link: it hands the token and the continuation to Better Auth.
	const opensLink = Effect.fnUntraced(function* (kind: Kind, reader: Caller = {}) {
		const link = new URL(Redacted.value((yield* latest(kind)).url));
		const token = link.searchParams.get("token") ?? "";
		const path = kind === "ResetPassword" ? `reset-password/${token}` : "verify-email";
		const { body, headers, status } = yield* auth(`${path}${link.search.replace("returnTo=", "callbackURL=")}`, reader);
		return { body, location: headers.get("location")?.replace(token, "<the token>"), status };
	});
	const asksForEmail = Effect.fnUntraced(function* (name: string, kind: Kind, { newAddress = `${name}-new`, on, returnTo }: EmailRequest = {}) {
		if (kind === "ConfirmNewAddress") {
			return `HTTP ${(yield* opensLink("ApproveEmailChange")).status}`;
		}
		const email = emailOf(name);
		const signedIn = { cookie: name, ...page };
		const [path, caller, body]: readonly [string, Caller, object] = {
			AccountAlreadyExists: ["sign-up/email", page, { "callbackURL": returnTo, email, name, password: CURRENT_PASSWORD }] as const,
			ApproveEmailChange: ["change-email", signedIn, { "callbackURL": returnTo, newEmail: emailOf(newAddress), password: CURRENT_PASSWORD }] as const,
			ConfirmAccount: ["send-verification-email", signedIn, { "callbackURL": returnTo, email }] as const,
			ResetPassword: ["request-password-reset", page, { email, redirectTo: returnTo }] as const,
		}[kind];
		const answer = yield* authRequest(on === undefined ? host : (state.secondHost ?? host), path, headersOf(caller), body);
		return answerWords(answer.status, answer.body, "accepted");
	});
	return {
		answerToResetOf: (name: string) =>
			Effect.map(auth("request-password-reset", page, { email: emailOf(name) }), ({ body, headers, status }) => ({
				body,
				headers: [...headers.keys()],
				status,
			})),
		asksForEmail,
		changesEmail: Effect.fnUntraced(function* (caller: Caller, password: unknown) {
			const newEmail = emailOf(caller.cookie === undefined ? "new-by-phone" : "new");
			const { body, status } = yield* auth("change-email", { ...page, ...caller }, { newEmail, password });
			return answerWords(status, body, "accepted");
		}),
		continuesAt: Effect.fnUntraced(function* (name: string, returnTo: string) {
			yield* TestClock.adjust("1 minute");
			const before = messages.length;
			const answer = yield* asksForEmail(name, "ResetPassword", { returnTo });
			return messages.length === before ? answer : (readable(yield* latest("ResetPassword")).returnTo ?? "the app's own page");
		}),
		emailsAfter: Effect.fnUntraced(function* (duration: Duration.Input, name: string, kinds: readonly Kind[]) {
			yield* TestClock.adjust(duration);
			const before = messages.length;
			yield* Effect.forEach(kinds, (kind) => asksForEmail(name, kind));
			return messages.slice(before).map(({ _tag }) => _tag);
		}),
		mailbox: () => messages.map(readable),
		mailSecrets: () => messages.flatMap((message) => [message.url, ...("token" in message ? [message.token] : [])].map(Redacted.value)),
		mailServiceIs: (condition: "down" | "up") => {
			state.mail.down = condition === "down";
		},
		opensLink,
		sentEmails: () => messages.map(({ _tag, user }) => `${_tag} to ${user.email.slice(0, user.email.indexOf("@"))}`),
		storedEmails: () =>
			Effect.map(
				stored(({ users }) => users),
				(users) => users.map(({ email }) => email),
			),
	};
}
