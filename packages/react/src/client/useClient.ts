import { useContext } from "react";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";
import { SubjectContext } from "#client/ActingFor.ts";
import { refuseUnprovidedConnection } from "#client/adapters/refuseUnprovidedConnection.ts";
import { useConnection } from "#client/useConnectionStatus.ts";

export function useClient<TContract extends ClientContract>(contract: TContract): ContractClient<TContract> {
	return refuseUnprovidedConnection(useConnection().clientFor(contract, useContext(SubjectContext)));
}
