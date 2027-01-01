import type { Rpc, RpcGroup } from "effect/rpc";
import { forSubject } from "@shivaedev/contract/forSubject.ts";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";

// A module in which one person works on the data of another, such as a coach. It has no operations until the code says whose data it means, so
// nobody writes into their own by mistake. The sentences exist only in the type: tsc prints one where that is missing.
export type Whose<TClient> = {
	readonly [K in Exclude<keyof TClient, "mine" | "of">]: `whose? write .mine.${K & string} or .of(person).${K & string}`;
} & {
	readonly mine: TClient;
	readonly of: (person: string) => For<TClient>;
};

// What `of` gives carries the person, so a form knows that it has to be made with `formFor`.
type For<TClient> = { readonly [K in keyof TClient]: TClient[K] & { readonly subject: string } };

type DelegatedIn<TMiddleware> = TMiddleware extends { readonly "~@shivaedev/contract/delegated"?: infer TDelegated } ? TDelegated : never;
type IsDelegated<TContract> = TContract extends RpcGroup.RpcGroup<infer TRpcs> ? Extract<DelegatedIn<Rpc.Middleware<TRpcs>>, true> : never;

type WhoseClient<TContract> = [IsDelegated<TContract>] extends [never] ? ContractClient<TContract> : Whose<ContractClient<TContract>>;
export type WhoseClients<TContracts> = { readonly [TKey in keyof TContracts]: WhoseClient<TContracts[TKey]> };

export function whose<TClient extends object>(client: TClient): Whose<TClient>;
export function whose(client: Readonly<Record<string, never>>): unknown {
	return { mine: client, of: (person: string) => forSubject(client, person) };
}

export function asksWhose({ declaration }: ClientContract): boolean {
	return declaration.subject?.delegated === true;
}
