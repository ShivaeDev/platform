import { createAuthClient } from "better-auth/client";
import { type Duration, Effect, Redacted } from "effect";
import { postgresTestDatabase } from "@shivaedev/rate-limit/postgresTestDatabase.ts";
import { changeEmail } from "#client/changeEmail.ts";
import type { AuthEmail } from "#server/better-auth/emails.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { clientAnswer } from "#test/app/authClientVerbs.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import { emailOf } from "#test/app/people.ts";
import { answerWords } from "#test/app/signInVerbs.ts";
import { type State, started } from "#test/app/state.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

type Kind = AuthEmail["_tag"];

interface EmailRequest {
	readonly newAddress?: string;
	readonly on?: "the second server";
	readonly returnTo?: string;
}

function readable(message: AuthEmail) {
	const { origin, pathname, searchParams } = new URL(Redacted.value(message.url));
	const { callbackURL: returnTo, token, ...query } = Object.fromEntries(searchParams);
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

export function emailVerbs(state: State, { headersOf, words }: Callers, tell: (line: string) => void) {
	const host = started(state);
	const { messages } = state.mail;
	function latest(kind: Kind) {
		const message = messages.findLast(({ _tag }) => _tag === kind);
		return message === undefined ? Effect.die(`No ${kind} email arrived`) : Effect.succeed(message);
	}
	// What the app's page does with a link: it hands the token and the continuation to Better Auth.
	const opensLink = Effect.fnUntraced(function* (kind: Kind) {
		tell(`the link of the latest ${kind} email is opened in a browser`);
		const link = new URL(Redacted.value((yield* latest(kind)).url));
		const token = link.searchParams.get("token") ?? "";
		const path = kind === "ResetPassword" ? `reset-password/${token}` : "verify-email";
		const { body, headers, status } = yield* authRequest(host, `${path}${link.search}`, {});
		return { body, location: headers.get("location")?.replace(token, "<the token>"), status };
	});
	const asksForEmail = Effect.fnUntraced(function* (name: string, kind: Kind, { newAddress = `${name}-new`, on, returnTo }: EmailRequest = {}) {
		tell(`${name} asks for ${kind}${on === undefined ? "" : ` on ${on}`}${returnTo === undefined ? "" : ` and wants to go on to ${returnTo}`}`);
		if (kind === "ConfirmNewAddress") {
			return `HTTP ${(yield* opensLink("ApproveEmailChange")).status}`;
		}
		const email = emailOf(name);
		const signedIn = { cookie: name, from: "the app" };
		const [path, caller, body]: readonly [string, Caller, object] = {
			AccountAlreadyExists: ["sign-up/email", { from: "the app" }, { "callbackURL": returnTo, email, name, password: CURRENT_PASSWORD }] as const,
			ApproveEmailChange: ["change-email", signedIn, { "callbackURL": returnTo, newEmail: emailOf(newAddress), password: CURRENT_PASSWORD }] as const,
			ConfirmAccount: ["send-verification-email", signedIn, { "callbackURL": returnTo, email }] as const,
			ResetPassword: ["request-password-reset", { from: "the app" }, { email, redirectTo: returnTo }] as const,
		}[kind];
		const answer = yield* authRequest(on === undefined ? host : (state.secondHost ?? host), path, headersOf(caller), body);
		return answerWords(answer.status, answer.body, "accepted");
	});
	// The windows follow the clock of the database, which the story clock does not move.
	function windowsPass(duration: Duration.Input) {
		tell(`${String(duration)} pass`);
		return Effect.flatMap(postgresTestDatabase, (storage) => storage.elapseWindows(duration));
	}
	const expireWindows = Effect.flatMap(postgresTestDatabase, (storage) => storage.expireWindows);
	return {
		answerToResetOf: Effect.fnUntraced(function* (name: string) {
			tell(`somebody asks for a new password for ${name}`);
			const { body, headers, status } = yield* authRequest(host, "request-password-reset", headersOf({ from: "the app" }), { email: emailOf(name) });
			return { body, headers: [...headers.keys()], status };
		}),
		asksForEmail,
		changesEmail: Effect.fnUntraced(function* (caller: Caller, password: unknown) {
			tell(`${words(caller)} asks for the address new@example.test with ${JSON.stringify(password)?.slice(0, 40) ?? "no password"}`);
			const { body, status } = yield* authRequest(host, "change-email", headersOf({ from: "the app", ...caller }), {
				newEmail: emailOf(caller.cookie === undefined ? "new-by-phone" : "new"),
				password,
			});
			return answerWords(status, body, "accepted");
		}),
		clientChangesEmail: (name: string, password: string = CURRENT_PASSWORD) => {
			tell(`${name} asks for a new address through the app's auth client`);
			const client = createAuthClient({ "baseURL": host.baseUrl, fetchOptions: { headers: headersOf({ cookie: name, from: "the app" }) } });
			return clientAnswer(changeEmail(client)({ "callbackURL": "/settings", newEmail: emailOf(`${name}-new`), password }));
		},
		continuesAt: Effect.fnUntraced(function* (name: string, returnTo: string) {
			yield* expireWindows;
			const before = messages.length;
			const answer = yield* asksForEmail(name, "ResetPassword", { returnTo });
			return messages.length === before ? answer : (readable(yield* latest("ResetPassword")).returnTo ?? "the app's own page");
		}),
		emailsAfter: Effect.fnUntraced(function* (duration: Duration.Input, name: string, kinds: readonly Kind[]) {
			yield* windowsPass(duration);
			const before = messages.length;
			yield* Effect.forEach(kinds, (kind) => asksForEmail(name, kind));
			return messages.slice(before).map(({ _tag }) => _tag);
		}),
		mailbox: () => Effect.sync(() => messages.map(readable)),
		mailSecrets: () =>
			Effect.sync(() => messages.flatMap((message) => [Redacted.value(message.url), ...("token" in message ? [Redacted.value(message.token)] : [])])),
		mailServiceIs: (condition: "down" | "up") =>
			Effect.sync(() => {
				tell(`the app's mail service is ${condition}`);
				state.mail.down = condition === "down";
			}),
		opensLink,
		sentEmails: () => Effect.sync(() => messages.map(({ _tag, user }) => `${_tag} to ${user.email.slice(0, user.email.indexOf("@"))}`)),
		storedEmails: () =>
			Effect.map(
				Effect.flatMap(authTestDatabase, (storage) => storage.users),
				(users) => users.map(({ email }) => email),
			),
		windowsPass,
	};
}
