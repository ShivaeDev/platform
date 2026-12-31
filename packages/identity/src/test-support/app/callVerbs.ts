import { Effect } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { type Caller, type Callers, spanOf } from "#test/app/callers.ts";

export function callVerbs({ account, answerTo, headersOf, host, idOf, named, rpc }: Callers) {
	const { lookups } = host;
	return {
		accountLookups: () => lookups.accounts,
		// The handler reads the linked accounts three times.
		accountReads: (caller: Caller) => answerTo(caller, (ask) => ask("linked.accounts", undefined)),
		callsAtOnce: (names: readonly string[]) =>
			Effect.forEach(
				names,
				(name, index) => {
					const requestId = `request-${index + 1}`;
					return Effect.map(
						answerTo({ cookie: name, requestId }, (ask) => Effect.map(ask("members.profile", undefined), ({ identity }) => String(identity.id))),
						(answer) => `${requestId}: ${named(answer)}`,
					);
				},
				{ concurrency: "unbounded" },
			),
		greeting: (caller: Caller) =>
			Effect.map(
				answerTo(caller, (ask) => ask("public.greeting", undefined)),
				named,
			),
		messageShown: (caller: Caller) => rpc(caller, (ask) => Effect.flip(ask("members.profile", undefined))).pipe(Effect.map(({ message }) => message)),
		recordsDiagnostics: (caller: Caller) =>
			Effect.promise(async () => {
				await (await fetch(`${host.baseUrl}/diagnostic`, { headers: headersOf(caller) })).text();
			}),
		sees: (caller: Caller) =>
			rpc(caller, (ask) => {
				const answer = answered(ask("members.profile", undefined));
				return caller.requestId === undefined ? answer : Effect.withParentSpan(answer, spanOf(caller.requestId));
			}),
		sessionId: (name: string) => account(name).session,
		sessionLookups: () => lookups.sessions,
		// What a caller could put inside a message when its request carries no credential.
		smuggled: (name: string) => ({ authorization: `Bearer ${account(name).credential}`, cookie: account(name).cookie, origin: host.baseUrl }),
		userId: idOf,
	};
}
