import type { Effect } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { type ActiveClient, Activity, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { type BindingComposition, composeBindings, liveBindings } from "@shivaedev/contract/composeBindings.ts";
import { HostVersion } from "@shivaedev/contract/HostVersion.ts";
import { type ContractClients, type Contracts, type ContractsClient, makeClient } from "@shivaedev/contract/makeClient.ts";
import { hostPage } from "#hostPage.ts";

export interface AppClient extends ActiveClient, BindingComposition {
	readonly hostPage: Atom.Atom<unknown>;
	readonly runtime: Atom.AtomRuntime<ContractsClient>;
	readonly sync: Effect.Effect<void, RpcClientError, ContractsClient>;
}

export interface Connected<TContracts extends Contracts> {
	readonly api: ContractClients<TContracts>;
	readonly client: AppClient;
}

export function connect<const TContracts extends Contracts>(contracts: TContracts, options?: ClientOptions): Connected<TContracts> {
	const made = makeClient({ ...contracts, hostVersion: HostVersion }, options);
	const { api, runtime, sync } = made;
	const parts = { [Activity]: clientActivity(made), hostPage: hostPage(api.hostVersion, runtime), runtime, sync };
	return { api, client: composeBindings(parts, liveBindings(api)) };
}
