import type { RpcMiddleware } from "effect/rpc";
import type { Component } from "effect/ui";
import type { ContractQuery } from "@shivaedev/contract/Bound.ts";
import type { Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import type { SessionUser } from "@shivaedev/identity/identity.ts";
import type { PermissionCheck } from "@shivaedev/identity/permissionMiddleware.ts";
import type { Page } from "#ui/pages.ts";
import type { SendServices } from "#ui/Sending.ts";

// What a ready part of a page needs of the app around it. These are only types: a part names them among its requirements, and `sessionApp`
// takes away what the app has.
export interface NeedsAuth {
	readonly "~@shivaedev/client/NeedsAuth": true;
}

export interface NeedsContract<out TName extends string> {
	readonly "~@shivaedev/client/NeedsContract": TName;
}

export interface ForSignedIn {
	readonly "~@shivaedev/client/ForSignedIn": true;
}

export interface ForHolder<out TPermission extends string> {
	readonly "~@shivaedev/client/ForHolder": TPermission;
}

type PermissionIn<TCheck> = TCheck extends PermissionCheck<infer N, infer S> ? `${N}:${S}` : never;
export type PermissionsOf<TQueries> = PermissionIn<ChecksOf<TQueries[keyof TQueries]>>;
export type Granted<TWho> = TWho extends { readonly name: infer N extends string; readonly strength: infer S extends string }
	? S extends "any"
		? `${N}:any` | `${N}:own`
		: `${N}:${S}`
	: never;
export type HolderOf<TPermission extends string> = TPermission extends string ? ForHolder<TPermission> : never;

type ProvidedBy<TCheck> = TCheck extends { readonly [RpcMiddleware.TypeId]: { readonly provides: infer TProvides } } ? TProvides : never;
export type SignInFor<TChecks> = [Extract<ProvidedBy<TChecks>, SessionUser>] extends [never] ? never : ForSignedIn;

interface RefusalOfAnyAuthAction {
	readonly code: unknown;
}
type SignedOutError<E> = Exclude<Extract<E, Unauthorized>, RefusalOfAnyAuthAction>;
export type SignInOf<E> = [0] extends [1 & E] ? never : [SignedOutError<E>] extends [never] ? never : ForSignedIn;

export type ChecksOf<TQuery> = [0] extends [1 & TQuery]
	? never
	: TQuery extends ContractQuery<unknown, unknown, infer TChecks>
		? TChecks
		: TQuery extends readonly (infer TEach)[]
			? ChecksOf<TEach>
			: never;

export interface AtPath<out TPath extends string> {
	readonly "~@shivaedev/client/PageAt": TPath;
}

export type PageAt<TPath extends string> = TPath extends string ? AtPath<TPath> : never;

export type Needs = NeedsAuth | NeedsContract<string> | PageAt<string>;

type RunNeeds = ForSignedIn | NeedsAuth | NeedsContract<string>;
export type NeedsOfRun<R> = Extract<R, RunNeeds>;
export type MayRun = RunNeeds | SendServices;

export type NameOf<TContract> = TContract extends { readonly declaration: { readonly name: infer TName extends string } } ? TName : never;
export type ContractFor<TContract> = TContract extends unknown ? NeedsContract<NameOf<TContract>> : never;

type Names<TPages> = keyof TPages & string;

export type LacksContract<R> =
	R extends NeedsContract<infer TName> ? `Name the contract ${TName} in connect({ … }): a page, the shell or a part uses it` : never;
export type LacksAuth<R> = R extends NeedsAuth ? "A page uses an action for accounts: give the auth that makeAuth() makes" : never;

// The compiler prints a type by its name, so the sentences stand in a property, which has none.
interface PagesLack<TRoutes, TPages, TGiven> {
	readonly pages: `The route ${Exclude<Names<TRoutes>, keyof TPages>} has no page: spread the pages of its package into pages, or write one`;
	readonly place: {
		readonly [K in Names<TPages>]: TPages[K] extends Page<never, infer R> ? Placeless<K, Exclude<R, TGiven>> : never;
	}[Names<TPages>];
	readonly routes: `The page ${Exclude<Names<TPages>, keyof TRoutes>} has no route: spread the routes of its package into Route.union, or write one`;
}
type Placeless<K extends string, R> =
	R extends AtPath<infer TPath>
		? `${K} leads to ${TPath}, and no route has that address`
		: R extends Component.Shared<"Session">
			? `${K} needs somebody who is signed in: give it who: "signedIn"`
			: never;

export type WrongPages<TRoutes, TPages, TGiven> = PagesLack<TRoutes, TPages, TGiven>[[Exclude<Names<TRoutes>, keyof TPages>] extends [never]
	? [Exclude<Names<TPages>, keyof TRoutes>] extends [never]
		? "place"
		: "routes"
	: "pages"];

export type Unless<TWrong, T> = [TWrong] extends [never] ? T : TWrong;
export type SignInToSend<TChecks, E> = [TChecks] extends [never] ? SignInOf<E> : SignInFor<TChecks>;
