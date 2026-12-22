import { useAtomValue } from "@effect/atom-react";
import { createElement, type ReactNode } from "react";
import { type ActiveClient, type ConnectionStatus, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { ConnectionContext, useConnection } from "#client/useConnection.ts";

export function ConnectionProvider({ children, client }: { readonly children?: ReactNode; readonly client: ActiveClient }): ReactNode {
	return createElement(ConnectionContext.Provider, { value: client }, children);
}

export function useConnectionStatus(): ConnectionStatus {
	return useAtomValue(clientActivity(useConnection("useConnectionStatus")).connectionStatus);
}
