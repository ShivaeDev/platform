import { createAuthClient } from "better-auth/client";
import { Effect, Predicate } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { runningCommands } from "@shivaedev/contract/runningCommands.ts";
import { AuthFailure } from "#client/AuthFailure.ts";
import { type AuthActionResult, authCall } from "#client/adapters/authCall.ts";
import type { Host } from "#test/app/host.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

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

export function authClientVerbs(host: Host, tell: (line: string) => void) {
	const client = createAuthClient({ "baseURL": host.baseUrl, fetchOptions: { headers: { origin: host.baseUrl } } });
	function call<A, E extends object>(run: (signal: AbortSignal) => Promise<AuthActionResult<A, E>>) {
		return clientAnswer(authCall((_: undefined, signal) => run(signal))(undefined));
	}
	return {
		appUpdateDuring,
		clientSignIn: (name: string, password = CURRENT_PASSWORD) => {
			tell(`${name} signs in through the app's auth client`);
			return call((signal) => client.signIn.email({ email: emailOf(name), password }, { signal }));
		},
		clientSignUp: (name: string) => {
			tell(`${name} signs up through the app's auth client`);
			return call((signal) => client.signUp.email({ email: emailOf(name), name, password: CURRENT_PASSWORD }, { signal }));
		},
	};
}
