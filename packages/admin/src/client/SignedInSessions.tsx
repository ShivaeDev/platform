import { useRouteContext } from "@tanstack/react-router";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
import type { SessionRouteContext } from "@shivaedev/react/client/sessionRoot.ts";
import { SessionsView } from "#client/SessionsView.ts";
import type { SessionsPage } from "#sessions/Page.ts";

export function SignedInSessions({ client }: { readonly client: ContractClient<typeof SessionsPage.contract> }) {
	const { auth, session }: SessionRouteContext = useRouteContext({ strict: false });
	const signOut = useSignOut(auth.signOut);
	return (
		<SessionsView
			currentSessionId={session()?.session?.id}
			list={client.list.query}
			onCurrentSessionRevoked={signOut.dispatch}
			revoke={client.revoke}
		/>
	);
}
