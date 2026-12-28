import { DateTime } from "effect";
import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ProgramRow } from "#client/ProgramRow.tsx";
import { pageLook } from "#client/pageLook.ts";

interface ConnectedApp {
	readonly clientId: string;
	readonly connectedAt: DateTime.Utc;
	readonly name: string | null;
}

export function ConnectedAppsList() {
	const list = useQuery(useClient(ConnectedClients).list.query());
	return <QueryView content={(apps) => <Apps apps={apps} />} query={list} />;
}

function Apps({ apps }: { readonly apps: readonly ConnectedApp[] }) {
	if (apps.length === 0) {
		return <p style={{ ...pageLook.muted, margin: "0.5rem 0 0" }}>Nothing is connected yet.</p>;
	}
	return (
		<ul style={pageLook.list}>
			{apps.map((app) => (
				<ConnectedAppRow app={app} key={app.clientId} />
			))}
		</ul>
	);
}

function ConnectedAppRow({ app: { clientId, connectedAt, name } }: { readonly app: ConnectedApp }) {
	const disconnect = useAction(useClient(ConnectedClients).disconnect);
	return (
		<ProgramRow
			action="Disconnect"
			detail={`Connected ${DateTime.formatLocal(connectedAt, { dateStyle: "medium" })}`}
			disabled={disconnect.pending}
			name={name ?? "A program without a name"}
			onAction={() => disconnect.dispatch({ clientId })}
		/>
	);
}
