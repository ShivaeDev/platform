import { useAtomValue } from "@effect/atom-react";
import { useContext } from "react";
import { type ActiveClient, type ConnectionStatus, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { refuseUnroutedStatus } from "#client/adapters/refuseUnroutedStatus.ts";
import { ConnectionContext } from "#client/ConnectionContext.ts";

// Module routes and the shell never hold the app's connection, so under a session router the status comes from the connection it routes.
export function useConnectionStatus(client?: ActiveClient): ConnectionStatus {
	const routed = useContext(ConnectionContext);
	return useAtomValue(clientActivity(refuseUnroutedStatus(client ?? routed)).connectionStatus);
}
