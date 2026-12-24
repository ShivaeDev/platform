import { DateTime } from "effect";
import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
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
		<ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
			{apps.map((app) => (
				<ConnectedAppRow app={app} key={app.clientId} />
			))}
		</ul>
	);
}

function ConnectedAppRow({ app: { clientId, connectedAt, name } }: { readonly app: ConnectedApp }) {
	const disconnect = useAction(useClient(ConnectedClients).disconnect);
	const shown = name ?? "A program without a name";
	return (
		<li
			style={{
				alignItems: "center",
				borderBottom: "1px solid var(--border)",
				display: "flex",
				gap: "0.75rem",
				padding: "0.75rem 0",
			}}
		>
			<div style={{ flex: 1, minWidth: 0 }}>
				<bdi style={pageLook.name}>{shown}</bdi>
				<span style={pageLook.muted}>Connected {DateTime.formatLocal(connectedAt, { dateStyle: "medium" })}</span>
			</div>
			<button
				aria-label={`Disconnect ${shown}`}
				disabled={disconnect.pending}
				onClick={() => disconnect.dispatch({ clientId })}
				style={pageLook.button}
				type="button"
			>
				Disconnect
			</button>
		</li>
	);
}
