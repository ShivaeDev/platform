import { useRouteContext } from "@tanstack/react-router";
import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
import type { SessionRouteContext } from "@shivaedev/react/client/sessionRoot.ts";
import { useAuth } from "@shivaedev/react/client/useAuth.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { SessionsView } from "#client/SessionsView.ts";
import { SessionsPage } from "#sessions/Page.ts";

export function SignedInSessions() {
	const client = useClient(SessionsPage.contract);
	const { session }: SessionRouteContext = useRouteContext({ strict: false });
	const signOut = useSignOut(useAuth().signOut);
	return (
		<SessionsView
			currentSessionId={session()?.session?.id}
			list={client.list.query}
			onCurrentSessionRevoked={signOut.dispatch}
			revoke={client.revoke}
		/>
	);
}
