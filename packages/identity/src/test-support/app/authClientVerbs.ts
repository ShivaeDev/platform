import { createAuthClient } from "better-auth/client";
import { Effect, Predicate } from "effect";
import { AuthFailure } from "#client/AuthFailure.ts";
import { type AuthActionResult, authCall } from "#client/adapters/authCall.ts";
import type { Host } from "#test/app/host.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

const APP_CODES = ["MEMBERS_ONLY", "MAIL_UNAVAILABLE"] as const;

function refusalOf(failure: { readonly cause: unknown; readonly code: string }) {
	const wire = Predicate.hasProperty(failure.cause, "code") ? String(failure.cause.code) : "none";
	return { code: failure.code, known: failure instanceof AuthFailure, wire };
}

export function clientAnswer<A, R>(call: Effect.Effect<A, { readonly cause: unknown; readonly code: string }, R>) {
	return Effect.match(call, { onFailure: refusalOf, onSuccess: () => "accepted" });
}

export function authClientVerbs(host: Host, tell: (line: string) => void) {
	const client = createAuthClient({ "baseURL": host.baseUrl, fetchOptions: { headers: { origin: host.baseUrl } } });
	function call<A, E extends object>(run: (signal: AbortSignal) => Promise<AuthActionResult<A, E>>, codes: readonly string[]) {
		return clientAnswer(authCall((_: undefined, signal) => run(signal), codes)(undefined));
	}
	return {
		clientSignIn: (name: string, { codes = APP_CODES, password = CURRENT_PASSWORD }: { codes?: readonly string[]; password?: string } = {}) => {
			tell(`${name} signs in through the app's auth client, which declares ${codes.length === 0 ? "no codes" : codes.join(", ")}`);
			return call((signal) => client.signIn.email({ email: emailOf(name), password }, { signal }), codes);
		},
		clientSignUp: (name: string) => {
			tell(`${name} signs up through the app's auth client`);
			return call((signal) => client.signUp.email({ email: emailOf(name), name, password: CURRENT_PASSWORD }, { signal }), APP_CODES);
		},
	};
}
