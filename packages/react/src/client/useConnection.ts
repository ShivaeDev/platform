import { createContext, useContext } from "react";
import type { ActiveClient } from "@shivaedev/contract/clientActivity.ts";
import { refuseUnprovidedConnection } from "#client/adapters/refuseUnprovidedConnection.ts";

export const ConnectionContext = createContext<ActiveClient | undefined>(undefined);

export function useConnection(hook: string): ActiveClient {
	return refuseUnprovidedConnection(useContext(ConnectionContext), hook);
}
