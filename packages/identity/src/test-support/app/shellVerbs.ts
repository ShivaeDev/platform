import { Deferred, Effect, Fiber, Predicate } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import type { Callers } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import { emailOf } from "#test/app/people.ts";
import { phoneGoogleVerbs } from "#test/app/phoneGoogleVerbs.ts";
import { NATIVE_ORIGIN } from "#test/app/settings.ts";
import { nativeShell } from "#test/app/shell.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

function accepted<A>(call: () => Promise<{ readonly data: A; readonly error: { readonly status: number } | null }>) {
	return Effect.flatMap(Effect.promise(call), ({ data, error }) =>
		error === null ? Effect.succeed(data) : Effect.die(`The shell's call answered ${error.status}`),
	);
}

export function shellVerbs(callers: Callers) {
	const { account, host, named } = callers;
	const shell = nativeShell(host);
	const { stored } = shell.credential;
	let held: { readonly check: Fiber.Fiber<string>; readonly release: Deferred.Deferred<void> } | undefined;
	function sessionName(body: unknown) {
		return Predicate.hasProperty(body, "user") && Predicate.hasProperty(body.user, "id") ? named(String(body.user.id)) : "no session";
	}
	const checkSession = Effect.map(
		accepted(() => shell.auth.getSession()),
		sessionName,
	);
	return {
		...phoneGoogleVerbs(callers, shell),
		deviceLocale: () => new Intl.DateTimeFormat().resolvedOptions().locale,
		heldCheckAnswers: () =>
			held === undefined
				? Effect.die("No session check is held")
				: Deferred.succeed(held.release, undefined).pipe(Effect.andThen(Fiber.join(held.check))),
		shellChecksSession: () => checkSession,
		shellCredentialsModes: () => [...shell.modes],
		// A session that began without the shell.
		shellHolds: (name: string) => {
			stored.value = account(name).credential;
		},
		// The phone locks, and its storage reads as empty.
		shellLocks: () => {
			stored.locked = true;
		},
		shellPreflight: (path: string) => {
			const preflight = shell.preflights.findLast((sent) => sent.path === path);
			return preflight === undefined ? "no preflight" : `${preflight.granted ? "granted" : "refused"} for ${preflight.requested.join(", ")}`;
		},
		shellReadsProfileOverSocket: () => {
			const profile = Effect.map(Effect.scoped(shell.readOverSocket()), ({ identity }) => `${named(String(identity.id))}'s profile`);
			return answered(profile);
		},
		shellReportsError: () =>
			Effect.promise(async () => {
				const response = await fetch(`${host.baseUrl}/_platform/errors`, {
					body: JSON.stringify({ kind: "error", message: "Cannot open the note", url: `${NATIVE_ORIGIN}/notes` }),
					headers: {
						"content-type": "application/json",
						origin: NATIVE_ORIGIN,
						...(stored.value === null ? {} : { authorization: `Bearer ${stored.value}` }),
					},
					method: "POST",
				});
				return response.status;
			}),
		shellSendsHeldSessionCheck: Effect.fnUntraced(function* () {
			const hold = { arrived: yield* Deferred.make<void>(), release: yield* Deferred.make<void>() };
			shell.network.hold = hold;
			held = { check: yield* Effect.forkScoped(checkSession), release: hold.release };
			yield* Deferred.await(hold.arrived);
		}),
		shellSignsIn: (name: string) => accepted(() => shell.auth.signIn.email({ email: emailOf(name), password: CURRENT_PASSWORD })),
		shellSignsOut: () => accepted(() => shell.auth.signOut()),
		storedCredentialSession: () =>
			stored.value === null
				? Effect.succeed("no credential")
				: Effect.map(authRequest(host, "get-session", { authorization: `Bearer ${stored.value}` }), ({ body }) => sessionName(JSON.parse(body))),
	};
}
