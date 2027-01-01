import { Effect, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { renewConnection } from "@shivaedev/contract/renewConnection.ts";
import type { AppClient } from "#ui/connect.ts";
import { type Followed, sessionNow } from "#ui/watchesSession.ts";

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
// visitor who has just become somebody. Whoever the device remembers had their cookie from the start, so the first answer about them changes
// nothing, also when it names a newer session.
export function followsSession(followed: Followed, person?: string) {
	const { auth, client, page, registry } = followed;
	let known: string | null | undefined = sessionNow(followed) === null ? null : undefined;
	let isAnswered = false;
	return page.subscribe(
		auth.session.atom,
		(check) => {
			const session = AsyncResult.value(check);
			if (Option.isNone(session) || (person !== undefined && session.value?.user.id !== person)) {
				return;
			}
			const now = session.value?.session.id ?? null;
			if (check.waiting) {
				known = isAnswered || now === null ? known : undefined;
				return;
			}
			const isNew = now !== null && known !== undefined && known !== now;
			if (isNew && registry.getNodes().has(client.runtime)) {
				registry.set(renewal, client);
			}
			isAnswered = true;
			known = now;
		},
		{ immediate: true },
	);
}
