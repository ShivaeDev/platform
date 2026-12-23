import { Context, type Effect, type Layer, type Scope } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRpc from "effect/reactivity/AtomRpc";
import type { Rpc, RpcClient, RpcGroup } from "effect/rpc";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import { automaticLive, type LiveBound } from "#automaticLive.ts";
import type { Bound } from "#Bound.ts";
import { bindOperations } from "#bindOperations.ts";
import type { ClientOptions } from "#ClientOptions.ts";
import type { ActiveClient } from "#clientActivity.ts";
import { clientOperations } from "#clientOperations.ts";
import type { Contract, Declared } from "#contract.ts";
import { forSubject } from "#forSubject.ts";
import type { CommandShape, QueryShape, StreamShape } from "#operation.ts";
import { rpcClient } from "#rpcClient.ts";

// Every client made from contracts shares this service identity, so a contract's bound type does not depend on the record it was made from.
export interface ContractsClient {
	readonly ContractsClient: unique symbol;
}

export interface ClientContract {
	readonly annotations: Context.Context<never>;
	readonly declaration: Declared<string, readonly QueryShape[], readonly CommandShape[], readonly StreamShape[]>;
	readonly requests: ReadonlyMap<string, Rpc.Any>;
}

export type Contracts = Readonly<Record<string, ClientContract>>;

export type ContractClient<TContract> =
	TContract extends Contract<infer TName, infer TQueries, infer TCommands, infer TRpcs, infer TStreams>
		? Bound<TName, TQueries, TCommands, TRpcs, ContractsClient, TStreams> & LiveBound
		: never;

export type ContractClients<TContracts extends Contracts> = { readonly [TKey in keyof TContracts]: ContractClient<TContracts[TKey]> };

// Finds the binding of a contract that the client was made from. A subject binds it to that account where the contract lets its
// caller act for another one, and changes nothing for a contract that only ever works on the caller's own data.
export type ClientFor = <TContract extends ClientContract>(contract: TContract, subject?: string) => ContractClient<TContract> | undefined;

type ContractRpcs<TContracts extends Contracts> = { [TKey in keyof TContracts]: RpcGroup.Rpcs<TContracts[TKey]> }[keyof TContracts];

export type MadeClient<TContracts extends Contracts> = Layer.Layer<ContractsClient> &
	ActiveClient & {
		readonly api: ContractClients<TContracts>;
		readonly Client: AtomRpc.AtomRpcClient<ContractsClient, string, ContractRpcs<TContracts>>;
		readonly client: Effect.Effect<
			RpcClient.RpcClient<ContractRpcs<TContracts>, RpcClientError>,
			never,
			Scope.Scope | Rpc.MiddlewareClient<ContractRpcs<TContracts>>
		>;
		readonly clientFor: ClientFor;
		readonly runtime: Atom.AtomRuntime<ContractsClient>;
		readonly sync: Effect.Effect<void, RpcClientError, ContractsClient>;
	};

export function makeClient<const TContracts extends Contracts>(contracts: TContracts, options?: ClientOptions): MadeClient<TContracts>;
export function makeClient(contracts: Contracts, options: ClientOptions = {}): Layer.Layer<never> {
	const list = Object.values(contracts);
	const source = {
		annotations: Context.mergeAll(...list.map((contract) => contract.annotations)),
		requests: new Map(list.flatMap((contract) => [...contract.requests])),
	};
	const { activity, connection } = rpcClient("@shivaedev/contract/Contracts", source, options);
	const bound = Object.entries(contracts).map(([key, { declaration }]) => {
		const automatic = automaticLive(connection.Client, activity, declaration.name);
		const operations = clientOperations(connection.Client, activity, automatic);
		return { api: [key, bindOperations(declaration, operations, automatic.subscription)] as const, sync: operations.sync };
	});
	const byContract = new Map(list.map((contract, index) => [contract, bound[index]?.api[1]]));
	return Object.assign(connection, {
		api: Object.fromEntries(bound.map((binding) => binding.api)),
		clientFor: (contract: ClientContract, subject?: string) => {
			const client = byContract.get(contract);
			const delegated = contract.declaration.subject?.delegated === true;
			return client !== undefined && subject !== undefined && delegated ? forSubject(client, subject) : client;
		},
		sync: bound[0]?.sync,
	});
}
