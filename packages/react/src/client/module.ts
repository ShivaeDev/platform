import type { AnyRoute, AnyRouteMatch } from "@tanstack/react-router";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { ReactNode } from "react";
import type { ClientContract, ContractClients, Contracts, ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import type { FailureChoices } from "#client/failures.ts";
import type { sessionRoot } from "#client/sessionRoot.ts";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly marketing?: true;
		readonly title?: string;
	}
}

export interface SessionAuth {
	readonly signOut: Atom.AtomResultFn<void, unknown, unknown>;
}

export type SessionUser = PermissionSession & { readonly session?: { readonly id: string }; readonly user: { readonly id: string } };

// The application declares its auth, modules and session types once, overriding the optional ones, as TanStack Router's own Register works.
export interface Register extends Partial<{ readonly auth: SessionAuth; readonly modules: readonly ClientModule[]; readonly session: SessionUser }> {}

export type RegisteredAuth = Register extends { readonly auth: infer TAuth extends SessionAuth } ? TAuth : SessionAuth;

export type RegisteredSession = Register extends { readonly session: infer TSession extends SessionUser } ? TSession : SessionUser;

type ContractOf<TModule> = TModule extends { readonly contracts: infer TContracts } ? TContracts[keyof TContracts] : never;

export type RegisteredContract = Register extends { readonly modules: infer TModules extends readonly ClientModule[] }
	? ContractOf<TModules[number]>
	: ClientContract;

export type RootRoute = ReturnType<typeof sessionRoot>;

export interface ShellQuery {
	readonly loader: (context: never) => Promise<unknown>;
	readonly matchQuery: (match: AnyRouteMatch) => { readonly atom: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>> };
	readonly queryFailures: FailureChoices["failures"];
	readonly useQuery: (...args: never) => unknown;
}

export interface ModuleParts<TRoute extends AnyRoute = AnyRoute, TShell extends ShellQuery = ShellQuery> {
	readonly footer?: ReactNode;
	readonly menu?: readonly ReactNode[];
	readonly overlays?: readonly ReactNode[];
	readonly routes?: (root: RootRoute) => readonly TRoute[];
	readonly shell?: TShell;
	readonly warm?: readonly Atom.Atom<unknown>[];
}

// The app hands each module the bindings of whichever contracts it names, so a module's clients keep its own contracts' types.
export type BindContracts = <TContracts extends Contracts>(contracts: TContracts) => ContractClients<TContracts>;

export interface ModuleConnection {
	readonly runtime: Atom.AtomRuntime<ContractsClient>;
}

export interface ClientModule<TRoute extends AnyRoute = AnyRoute, TShell extends ShellQuery = ShellQuery, TContracts extends Contracts = Contracts> {
	readonly connect: (clientsFor: BindContracts, connection: ModuleConnection) => ModuleParts<TRoute, TShell>;
	readonly contracts: TContracts;
}

export function clientModule<const TContracts extends Contracts, TRoute extends AnyRoute = never, TShell extends ShellQuery = never>(
	contracts: TContracts,
	connect: (clients: ContractClients<TContracts>, connection: ModuleConnection) => ModuleParts<TRoute, TShell>,
): ClientModule<TRoute, TShell, TContracts>;
export function clientModule(
	contracts: Contracts,
	connect: (clients: ContractClients<Contracts>, connection: ModuleConnection) => ModuleParts,
): ClientModule {
	return { connect: (clientsFor, connection) => connect(clientsFor(contracts), connection), contracts };
}
