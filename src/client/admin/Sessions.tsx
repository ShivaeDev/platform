import { SessionsView } from "@shivaedev/admin/client/SessionsView.ts";
import type { SessionsPage } from "@shivaedev/admin/sessions/Page.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
import type { AuthActions } from "#client/adapters/auth.ts";

export function AdminSessions({
	auth,
	client,
	currentSessionId,
}: {
	readonly auth: AuthActions;
	readonly client: ContractClient<typeof SessionsPage.contract>;
	readonly currentSessionId: string | undefined;
}) {
	const signOut = useSignOut(auth.signOut);
	return (
		<SessionsView currentSessionId={currentSessionId} list={client.list.query} onCurrentSessionRevoked={signOut.dispatch} revoke={client.revoke} />
	);
}
