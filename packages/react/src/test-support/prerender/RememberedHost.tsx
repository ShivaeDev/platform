import type { RouterHistory } from "@tanstack/react-router";
import { Option } from "effect";
import type { ClientApp } from "#client/app.ts";
import type { RememberedAuthSession } from "#client/authSession.ts";
import { useQuery } from "#client/resultState.ts";
import { SessionApp } from "#client/SessionApp.ts";
import { auth } from "#test/prerender/auth.ts";
import type { RememberedClient } from "#test/remembered-session/client.ts";
import { Notices } from "#test/session-app/screens.tsx";

// Reads the session the way an application's root does: a session remembered on this device is known before the check answers.
export function RememberedHost({
	app,
	client,
	history,
	session,
}: {
	readonly app: ClientApp;
	readonly client: RememberedClient;
	readonly history: RouterHistory;
	readonly session: RememberedAuthSession<unknown>;
}) {
	const query = useQuery(session.atom);
	const known = Option.isSome(query.data) || !query.pending;
	return (
		<SessionApp
			app={app}
			auth={auth}
			checking={<p role="status">Checking your session</p>}
			history={history}
			home={() => <h1>Your tallies</h1>}
			notices={Notices}
			persist={client.memory}
			recheck={session.refresh}
			session={known ? Option.getOrNull(query.data) : undefined}
		/>
	);
}
