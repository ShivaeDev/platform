import { createContext, createElement, type ReactNode, useContext } from "react";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";
import { refuseUnprovidedConnection } from "#client/adapters/refuseUnprovidedConnection.ts";
import type { RegisteredContract } from "#client/module.ts";
import { useConnection } from "#client/useConnectionStatus.ts";

const SubjectContext = createContext<string | undefined>(undefined);

export interface ActingForProps {
	readonly children?: ReactNode;
	readonly subject: string;
}

export function ActingFor({ children, subject }: ActingForProps): ReactNode {
	// Another account starts everything below afresh, so a form never saves for one person what was typed for another.
	return createElement(SubjectContext.Provider, { key: subject, value: subject }, children);
}

type Unregistered<TContract> = TContract extends RegisteredContract ? unknown : "name this contract in a clientModule of the app";

export function useClient<TContract extends ClientContract>(contract: TContract & Unregistered<TContract>): ContractClient<TContract> {
	return refuseUnprovidedConnection(useConnection().clientFor<TContract>(contract, useContext(SubjectContext)));
}
