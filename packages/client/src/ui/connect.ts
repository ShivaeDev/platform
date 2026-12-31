import type { Effect } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { type ActiveClient, Activity, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { HostVersion } from "@shivaedev/contract/HostVersion.ts";
import { type ClientFor, type ContractClients, type Contracts, type ContractsClient, makeClient } from "@shivaedev/contract/makeClient.ts";
import { hostPage } from "#hostPage.ts";

export interface AppClient<out TContracts = unknown> extends ActiveClient {
	readonly clientFor: ClientFor;
	readonly contracts: TContracts;
	readonly hostPage: Atom.Atom<unknown>;
	readonly renew: Effect.Effect<void, RpcClientError, ContractsClient>;
	readonly runtime: Atom.AtomRuntime<ContractsClient>;
	readonly sync: Effect.Effect<void, RpcClientError, ContractsClient>;
}

export interface Connected<TContracts extends Contracts> {
	readonly api: ContractClients<TContracts>;
	readonly client: AppClient<TContracts>;
}

export function connect<const TContracts extends Contracts>(contracts: TContracts, options?: ClientOptions): Connected<TContracts> {
	const made = makeClient({ ...contracts, hostVersion: HostVersion }, options);
	const { api, clientFor, renew, runtime, sync } = made;
	return {
		api,
		client: { [Activity]: clientActivity(made), clientFor, contracts, hostPage: hostPage(api.hostVersion, runtime), renew, runtime, sync },
	};
}
