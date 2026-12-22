import { Deferred, Effect, Fiber, Predicate } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { type Callers, NATIVE_ORIGIN } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import type { Host } from "#test/app/host.ts";
import { emailOf } from "#test/app/people.ts";
import type { NativeShell } from "#test/app/shell.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

export function shellVerbs(host: Host, shell: NativeShell, { account, named }: Callers, tell: (line: string) => void) {
	let held: { readonly check: Fiber.Fiber<string>; readonly release: Deferred.Deferred<void> } | undefined;
	function sessionName(body: unknown) {
		return Predicate.hasProperty(body, "user") && Predicate.hasProperty(body.user, "id") ? named(String(body.user.id)) : "no session";
	}
	const checkSession = Effect.promise(() => shell.auth.getSession()).pipe(
		Effect.flatMap(({ data, error }) =>
			error === null ? Effect.succeed(sessionName(data)) : Effect.die(`The session check answered ${error.status}`),
		),
	);
	return {
		deviceLocale: () => Effect.sync(() => new Intl.DateTimeFormat().resolvedOptions().locale),
		heldCheckAnswers: () => {
			tell("the held session check answers");
			return held === undefined
				? Effect.die("No session check is held")
				: Deferred.succeed(held.release, undefined).pipe(Effect.andThen(Fiber.join(held.check)));
		},
		reportedErrors: () =>
			Effect.sync(() =>
				host.logs
					.filter(({ annotations }) => annotations["browser.kind"] !== undefined)
					.map(({ annotations }) => (annotations["user.id"] === undefined ? "nobody" : named(String(annotations["user.id"])))),
			),
		shellChecksSession: () => {
			tell("the shell checks its session through its auth client");
			return checkSession;
		},
		shellCredentialsModes: () => Effect.sync(() => [...shell.modes]),
		shellHolds: (name: string) =>
			Effect.sync(() => {
				tell(`the shell holds a session of ${name}'s that began without the shell`);
				shell.credential.stored.value = account(name).credential;
			}),
		shellLocks: () =>
			Effect.sync(() => {
				tell("the phone locks, and its storage reads as empty");
				shell.credential.stored.locked = true;
			}),
		shellPreflight: (path: string) =>
			Effect.sync(() => {
				const preflight = shell.preflights.findLast((sent) => sent.path === path);
				return preflight === undefined ? "no preflight" : `${preflight.granted ? "granted" : "refused"} for ${preflight.requested.join(", ")}`;
			}),
		shellReadsProfileOverSocket: () =>
			Effect.gen(function* () {
				tell("the shell connects a new client and reads the profile over the socket");
				const answer = yield* answered(Effect.scoped(shell.readOverSocket()));
				return typeof answer === "string" ? answer : `${named(String(answer.identity.id))}'s profile`;
			}),
		shellReportsError: () => {
			tell("the shell reports an error with the credential it stores");
			const stored = shell.credential.stored.value;
			return Effect.promise(() =>
				fetch(`${host.baseUrl}/_platform/errors`, {
					body: JSON.stringify({ kind: "error", message: "Cannot open the note", url: `${NATIVE_ORIGIN}/notes` }),
					headers: {
						"content-type": "application/json",
						origin: NATIVE_ORIGIN,
						...(stored === null ? {} : { authorization: `Bearer ${stored}` }),
					},
					method: "POST",
				}),
			).pipe(Effect.map(({ status }) => status));
		},
		shellSendsHeldSessionCheck: () =>
			Effect.gen(function* () {
				tell("the shell sends a session check whose answer the network holds");
				const hold = { arrived: yield* Deferred.make<void>(), release: yield* Deferred.make<void>() };
				shell.network.hold = hold;
				held = { check: yield* Effect.forkScoped(checkSession), release: hold.release };
				yield* Deferred.await(hold.arrived);
			}),
		shellSignsIn: (name: string) => {
			tell(`${name} signs in through the shell's auth client`);
			return Effect.promise(() => shell.auth.signIn.email({ email: emailOf(name), password: CURRENT_PASSWORD })).pipe(
				Effect.flatMap(({ error }) => (error === null ? Effect.void : Effect.die(`Sign-in answered ${error.status}`))),
			);
		},
		shellSignsOut: () => {
			tell("the shell signs out through its auth client");
			return Effect.promise(() => shell.auth.signOut()).pipe(
				Effect.flatMap(({ error }) => (error === null ? Effect.void : Effect.die(`Sign-out answered ${error.status}`))),
			);
		},
		storedCredentialSession: () =>
			Effect.suspend(() => {
				const stored = shell.credential.stored.value;
				if (stored === null) {
					return Effect.succeed("no credential");
				}
				return authRequest(host, "get-session", { authorization: `Bearer ${stored}` }).pipe(Effect.map(({ body }) => sessionName(JSON.parse(body))));
			}),
		storedPreferences: (name: string) => host.preferences.get(account(name).user.id),
	};
}
