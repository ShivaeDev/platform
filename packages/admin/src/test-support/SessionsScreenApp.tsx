import type { Effect } from "effect";
import { useState } from "react";
import { SessionsView } from "#client/SessionsView.ts";
import type { sessionsHost } from "#test/sessionsHost.ts";

export function SessionsScreenApp({ engine }: { readonly engine: Effect.Success<ReturnType<typeof sessionsHost>> }) {
	const [signedOut, signOut] = useState(false);
	if (signedOut) {
		return <p>Signed out</p>;
	}
	return (
		<SessionsView
			currentSessionId={engine.viewerId()}
			list={engine.api.list.query}
			onCurrentSessionRevoked={() => signOut(true)}
			revoke={engine.api.revoke}
		/>
	);
}
