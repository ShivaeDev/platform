import { Effect, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { renewConnection } from "@shivaedev/contract/renewConnection.ts";
import type { AppClient } from "#ui/connect.ts";
import type { Followed } from "#ui/watchesSession.ts";

// It begins while the session is being read, and an atom cannot refresh what reads it.
const renewal = Atom.keepAlive(
	Atom.fn<AppClient>()((client) =>
		Effect.andThen(
			Effect.yieldNow,
			Effect.flatMap(AtomRegistry.AtomRegistry, (registry) => renewConnection(client, registry)),
		),
	),
);

export const connectionRenewed = Effect.flatMap(AtomRegistry.AtomRegistry, (registry) => {
	const now = registry.get(renewal);
	return AsyncResult.isInitial(now) && !now.waiting
		? Effect.void
		: Effect.exit(AtomRegistry.getResult(registry, renewal, { suspendOnWaiting: true }));
});

// The server knows an open connection by the session it began with, so a new session needs a new connection: of the same person, or of a
// visitor who has just become somebody. The session that the device remembers does not count, because the cookie may already be another one.
export function followsSession({ auth: { session }, client, page, registry }: Followed, person?: string) {
	let known: string | null | undefined;
	return page.subscribe(
		session.atom,
		(check) => {
			const answered = check.waiting ? Option.none() : AsyncResult.value(check);
			if (Option.isNone(answered) || (person !== undefined && answered.value?.user.id !== person)) {
				return;
			}
			const now = answered.value?.session.id ?? null;
			if (known !== undefined && now !== null && known !== now && registry.getNodes().has(client.runtime)) {
				registry.set(renewal, client);
			}
			known = now;
		},
		{ immediate: true },
	);
}
