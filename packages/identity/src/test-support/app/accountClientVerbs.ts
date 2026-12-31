import { createAuthClient } from "better-auth/client";
import { DateTime, Effect, Layer, Predicate, Redacted } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { runningCommands } from "@shivaedev/contract/runningCommands.ts";
import { memoryQueryStorage } from "@shivaedev/test-kits/contract/memoryQueryStorage.ts";
import { AuthFailure } from "#client/AuthFailure.ts";
import { accountClient } from "#client/account.ts";
import { type AuthActionResult, authCall } from "#client/adapters/authCall.ts";
import { rememberSession, SessionMemory } from "#client/SessionMemory.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

interface Refusal {
	readonly _tag: string;
	readonly code: string;
	readonly field?: string | undefined;
	readonly message: string;
}

function formAnswer<A, R>(command: Effect.Effect<A, Refusal, R>) {
	return Effect.match(command, {
		onFailure: ({ _tag, code, field, message }) => `${_tag} ${code}${field === undefined ? "" : ` at ${field}`}: ${message}`,
		onSuccess: (answer) => (Predicate.hasProperty(answer, "signedIn") ? { signedIn: answer.signedIn } : "accepted"),
	});
}

function refusalOf(failure: { readonly cause: unknown; readonly code: string }) {
	const wire = Predicate.hasProperty(failure.cause, "code") ? String(failure.cause.code) : "none";
	return { code: failure.code, known: failure instanceof AuthFailure, wire };
}

export function clientAnswer<A, R>(call: Effect.Effect<A, { readonly cause: unknown; readonly code: string }, R>) {
	return Effect.match(call, { onFailure: refusalOf, onSuccess: () => "accepted" });
}

// An app that wants to load its new version reads this before it does.
function appUpdateDuring<A, E, R>(call: Effect.Effect<A, E, R>) {
	return Effect.acquireUseRelease(
		Effect.sync(() => AtomRegistry.make()),
		Effect.fnUntraced(function* (registry) {
			const seen: string[] = [];
			registry.subscribe(runningCommands, (runs) => seen.push(runs ? "waits" : "may go on"), { immediate: true });
			yield* call;
			return seen;
		}),
		(registry) => Effect.sync(() => registry.dispose()),
	);
}

function sharedBrowser() {
	const { layer, users } = memoryQueryStorage();
	let session: string | null = null;
	const memory = SessionMemory.of({
		clear: Effect.sync(() => {
			session = null;
		}),
		read: Effect.sync(() => session),
		write: (value) =>
			Effect.sync(() => {
				session = value;
			}),
	});
	return { storage: Layer.merge(layer, Layer.succeed(SessionMemory, memory)), users };
}

export function accountClientVerbs({ account, headersOf, host, state }: Callers) {
	function clientOf(caller: Caller, onSuccess?: (answer: { readonly response: Response }) => void) {
		const headers = headersOf({ from: "the app", ...caller });
		return createAuthClient({ "baseURL": host.baseUrl, fetchOptions: { headers, ...(onSuccess === undefined ? {} : { onSuccess }) } });
	}
	function commands(...caller: Parameters<typeof clientOf>) {
		return accountClient(clientOf(...caller));
	}
	function latestToken(kind: "ConfirmAccount" | "ResetPassword") {
		const message = state.mail.messages.findLast(({ _tag }) => _tag === kind);
		return message !== undefined && "token" in message ? Redacted.value(message.token) : "no-such-link";
	}
	function call<A, E extends object>(run: (signal: AbortSignal) => Promise<AuthActionResult<A, E>>) {
		return clientAnswer(authCall((_: undefined, signal) => run(signal))(undefined));
	}
	return {
		appUpdateDuring,
		changesName: (caller: Caller, name: string) => formAnswer(commands(caller).changeName.run({ name })),
		changesPassword: (caller: Caller, newPassword: string, currentPassword: string = CURRENT_PASSWORD) => {
			function keepsCookie({ response }: { readonly response: Response }) {
				const [cookie = ""] = response.headers.get("set-cookie")?.split(";") ?? [];
				state.accounts.set("the browser that changed it", { ...account(caller.cookie ?? ""), cookie });
			}
			const passwords = {
				currentPassword: Redacted.make(currentPassword),
				newPassword: Redacted.make(newPassword),
			};
			return formAnswer(commands(caller, keepsCookie).changePassword.run(passwords));
		},
		clientChangesEmail: (name: string, password: string = CURRENT_PASSWORD) => {
			const input = { "callbackURL": "/settings", newEmail: emailOf(`${name}-new`), password: Redacted.make(password) };
			return formAnswer(commands({ cookie: name }).changeEmail.run(input));
		},
		clientSignIn: (name: string, password = CURRENT_PASSWORD) =>
			call((signal) => clientOf({}).signIn.email({ email: emailOf(name), password }, { signal })),
		clientSignUp: (name: string) =>
			call((signal) => clientOf({}).signUp.email({ email: emailOf(name), name, password: CURRENT_PASSWORD }, { signal })),
		confirmsAddress: () => formAnswer(commands({}).confirmEmail.run({ token: latestToken("ConfirmAccount") })),
		forgotPassword: (name: string, email: string = emailOf(name)) => formAnswer(commands({}).requestPasswordReset.run({ email })),
		leavesInTheApp: (caller: Caller) => formAnswer(commands(caller).signOut.run({})),
		resetsPassword: (newPassword: string) =>
			formAnswer(commands({}).resetPassword.run({ newPassword: Redacted.make(newPassword), token: latestToken("ResetPassword") })),
		signsIn: (name: string, password: string = CURRENT_PASSWORD) =>
			formAnswer(commands({}).signIn.run({ email: emailOf(name), password: Redacted.make(password) })),
		signsUp: (name: string, { email = emailOf(name), password = CURRENT_PASSWORD }: { readonly email?: string; readonly password?: string } = {}) =>
			formAnswer(commands({}).signUp.run({ "callbackURL": "/notes", email, name, password: Redacted.make(password) })),
		// One after the other they sign in there and read their notes; after each, whose notes the browser still has.
		useTheSameBrowser: Effect.fnUntraced(function* (...names: readonly string[]) {
			const { storage, users } = sharedBrowser();
			const expiresAt = DateTime.toDateUtc(DateTime.add(yield* DateTime.now, { days: 1 }));
			return yield* Effect.forEach(names, (name) => {
				const { session, user } = account(name);
				const verified = { session: { expiresAt, id: session }, user: { ...user, email: emailOf(name), emailVerified: true } };
				return Effect.map(rememberSession(verified).pipe(Effect.provide(storage)), () => {
					users.set(name, new Map());
					return [...users.keys()];
				});
			});
		}),
		wantsConfirmation: (caller: Caller, name: string) =>
			formAnswer(commands(caller).sendConfirmation.run({ "callbackURL": "/notes", email: emailOf(name) })),
	};
}
