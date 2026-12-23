import { createAuthClient } from "better-auth/client";
import { Effect, Predicate, Redacted } from "effect";
import { accountClient } from "#client/account.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { emailOf } from "#test/app/people.ts";
import { type State, started } from "#test/app/state.ts";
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

export function accountClientVerbs(state: State, { account, headersOf, words }: Callers, tell: (line: string) => void) {
	const host = started(state);
	function commands(caller: Caller, onSuccess?: (answer: { readonly response: Response }) => void) {
		const headers = headersOf({ from: "the app", ...caller });
		return accountClient(createAuthClient({ "baseURL": host.baseUrl, fetchOptions: { headers, ...(onSuccess === undefined ? {} : { onSuccess }) } }));
	}
	function latestToken(kind: "ConfirmAccount" | "ResetPassword") {
		const message = state.mail.messages.findLast(({ _tag }) => _tag === kind);
		return message !== undefined && "token" in message ? Redacted.value(message.token) : "no-such-link";
	}
	return {
		changesName: (caller: Caller, name: string) => {
			tell(`${words(caller)} takes the name ${name}`);
			return formAnswer(commands(caller).changeName.run({ name }));
		},
		changesPassword: (caller: Caller, newPassword: string, currentPassword: string = CURRENT_PASSWORD) => {
			tell(`${words(caller)} changes the password from ${currentPassword} to one of ${newPassword.length} characters`);
			function keepsCookie({ response }: { readonly response: Response }) {
				const [cookie = ""] = response.headers.get("set-cookie")?.split(";") ?? [];
				state.accounts.set("the browser that changed it", { ...account(caller.cookie ?? ""), cookie });
			}
			return formAnswer(
				commands(caller, keepsCookie).changePassword.run({
					currentPassword: Redacted.make(currentPassword),
					newPassword: Redacted.make(newPassword),
				}),
			);
		},
		clientChangesEmail: (name: string, password: string = CURRENT_PASSWORD) => {
			tell(`${name} asks for a new address through the app's auth client`);
			const input = { "callbackURL": "/settings", newEmail: emailOf(`${name}-new`), password: Redacted.make(password) };
			return formAnswer(commands({ cookie: name }).changeEmail.run(input));
		},
		confirmsAddress: () => {
			tell("the token of the latest confirmation email is used");
			return formAnswer(commands({}).confirmEmail.run({ token: latestToken("ConfirmAccount") }));
		},
		forgotPassword: (name: string, email: string = emailOf(name)) => {
			tell(`${name} forgot the password and enters the address ${email}`);
			return formAnswer(commands({}).requestPasswordReset.run({ email }));
		},
		leavesInTheApp: (caller: Caller) => {
			tell(`${words(caller)} signs out in the app`);
			return formAnswer(commands(caller).signOut.run({}));
		},
		resetsPassword: (newPassword: string) => {
			tell(`the link of the latest email is used to set a password of ${newPassword.length} characters`);
			return formAnswer(commands({}).resetPassword.run({ newPassword: Redacted.make(newPassword), token: latestToken("ResetPassword") }));
		},
		signsIn: (name: string, password: string = CURRENT_PASSWORD) => {
			tell(`${name} signs in through the form`);
			return formAnswer(commands({}).signIn.run({ "callbackURL": "/notes", email: emailOf(name), password: Redacted.make(password) }));
		},
		signsUp: (name: string, { email = emailOf(name), password = CURRENT_PASSWORD }: { readonly email?: string; readonly password?: string } = {}) => {
			tell(`${name} signs up through the form with ${email}`);
			return formAnswer(commands({}).signUp.run({ "callbackURL": "/notes", email, name, password: Redacted.make(password) }));
		},
		wantsConfirmation: (caller: Caller, name: string) => {
			tell(`${words(caller)} asks for the confirmation email of ${name} again`);
			return formAnswer(commands(caller).sendConfirmation.run({ "callbackURL": "/notes", email: emailOf(name) }));
		},
	};
}
