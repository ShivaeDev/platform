import { Effect, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { renewConnection } from "@shivaedev/contract/renewConnection.ts";
import { isUnauthorized } from "@shivaedev/errors/taxonomy.ts";
import type { Auth } from "#Auth.ts";
import type { AppClient } from "#ui/connect.ts";
import { sessionWatch } from "#ui/refusedSession.ts";
import { refusedSession } from "#ui/visitor.ts";

export interface Followed {
	readonly auth: Pick<Auth, "session">;
	readonly client: AppClient;
	readonly page: AtomRegistry.AtomRegistry;
	readonly registry: AtomRegistry.AtomRegistry;
}

export function sessionNow({ auth: { session }, page }: Pick<Followed, "auth" | "page">) {
	return Option.getOrNull(AsyncResult.value(page.get(session.atom)));
}

// Has the session asked for again when the server no longer knows who is there.
export function watchesSession(followed: Followed, person: () => string | undefined) {
	const { auth, client, page, registry } = followed;
	const { session } = auth;
	const sharedCheck = Effect.suspend(() =>
		page.get(session.atom).waiting ? AtomRegistry.getResult(page, session.atom, { suspendOnWaiting: true }) : session.refresh,
	).pipe(Effect.provideService(AtomRegistry.AtomRegistry, page));
	const recheck = Effect.suspend(() => {
		const before = person();
		return before === undefined
			? Effect.interrupt
			: Effect.flatMap(sharedCheck, (answer) => (answer?.user.id === before ? renewConnection(client, registry) : Effect.interrupt));
	});
	registry.set(sessionWatch, {
		recheck,
		refusedAgain: () => page.set(refusedSession, sessionNow(followed)?.session.id),
	});
	return (error: unknown) =>
		isUnauthorized(error) && person() !== undefined
			? Effect.asVoid(Effect.forkDetach(Effect.ignore(recheck), { startImmediately: true }))
			: Effect.void;
}
