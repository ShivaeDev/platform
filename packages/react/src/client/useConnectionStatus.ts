import { useAtomValue } from "@effect/atom-react";
import { createContext, createElement, type ReactNode, useContext } from "react";
import { type ActiveClient, type ConnectionStatus, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { refuseUnprovidedConnection } from "#client/adapters/refuseUnprovidedConnection.ts";

const ConnectionContext = createContext<ActiveClient | undefined>(undefined);

export function ConnectionProvider({ children, client }: { readonly children?: ReactNode; readonly client: ActiveClient }): ReactNode {
	return createElement(ConnectionContext.Provider, { value: client }, children);
}

export function useConnectionStatus(): ConnectionStatus {
	return useAtomValue(clientActivity(refuseUnprovidedConnection(useContext(ConnectionContext))).connectionStatus);
}
