import { useAtomValue } from "@effect/atom-react";
import type * as Atom from "effect/reactivity/Atom";
import { createContext, createElement, type ReactNode, useContext } from "react";
import { type ActiveClient, type ConnectionStatus, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import type { ClientFor, ContractsClient } from "@shivaedev/contract/makeClient.ts";
import { refuseUnprovidedConnection } from "#client/adapters/refuseUnprovidedConnection.ts";

export interface ConnectedClient extends ActiveClient {
	readonly clientFor: ClientFor;
	readonly runtime: Atom.AtomRuntime<ContractsClient>;
}

const ConnectionContext = createContext<ConnectedClient | undefined>(undefined);

export function ConnectionProvider({ children, client }: { readonly children?: ReactNode; readonly client: ConnectedClient }): ReactNode {
	return createElement(ConnectionContext.Provider, { value: client }, children);
}

export function useConnection(): ConnectedClient {
	return refuseUnprovidedConnection(useContext(ConnectionContext));
}

export function useConnectionStatus(): ConnectionStatus {
	return useAtomValue(clientActivity(useConnection()).connectionStatus);
}
