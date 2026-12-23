import { createAuthClient } from "better-auth/client";
import { Effect, Redacted } from "effect";
import { accountClient } from "#client/account.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { emailOf } from "#test/app/people.ts";
import { type State, started } from "#test/app/state.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

interface Refusal {
	readonly _tag: string;
	readonly field?: string | undefined;
	readonly message: string;
}

function formAnswer<A, R>(command: Effect.Effect<A, Refusal, R>) {
	return Effect.match(command, {
		onFailure: ({ _tag, field, message }) => `${_tag}${field === undefined ? "" : ` at ${field}`}: ${message}`,
		onSuccess: () => "accepted",
	});
}

export function accountClientVerbs(state: State, { headersOf, words }: Callers, tell: (line: string) => void) {
	const host = started(state);
	function commands(caller: Caller) {
		return accountClient(createAuthClient({ "baseURL": host.baseUrl, fetchOptions: { headers: headersOf({ from: "the app", ...caller }) } }));
	}
	return {
		changesPassword: (caller: Caller, newPassword: string, currentPassword: string = CURRENT_PASSWORD) => {
			tell(`${words(caller)} changes the password from ${currentPassword} to one of ${newPassword.length} characters`);
			return formAnswer(
				commands(caller).changePassword.run({ currentPassword: Redacted.make(currentPassword), newPassword: Redacted.make(newPassword) }),
			);
		},
		forgotPassword: (name: string, email: string = emailOf(name)) => {
			tell(`${name} forgot the password and enters the address ${email}`);
			return formAnswer(commands({}).requestPasswordReset.run({ email }));
		},
		resetsPassword: (newPassword: string) => {
			tell(`the link of the latest email is used to set a password of ${newPassword.length} characters`);
			const message = state.mail.messages.findLast(({ _tag }) => _tag === "ResetPassword");
			const token = message !== undefined && "token" in message ? Redacted.value(message.token) : "no-such-link";
			return formAnswer(commands({}).resetPassword.run({ newPassword: Redacted.make(newPassword), token }));
		},
	};
}
