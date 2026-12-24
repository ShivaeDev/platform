import type { AnyRoute, AnyRouteMatch } from "@tanstack/react-router";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { ComponentType, ReactNode } from "react";
import type { ContractClients, Contracts, ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { AccountClient } from "@shivaedev/identity/client/account.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import type { FailureChoices } from "#client/failures.ts";
import type { sessionRoot } from "#client/sessionRoot.ts";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly invitation?: true;
		readonly marketing?: true;
		readonly title?: string;
	}
}

// The account section shows a row for each of the account's commands that the application gives.
export interface SessionAuth extends Partial<Pick<AccountClient, "changeEmail" | "changeName" | "changePassword" | "sendConfirmation">> {
	readonly signOut: Atom.AtomResultFn<void, unknown, unknown>;
}

export type SessionUser = PermissionSession & { readonly session?: { readonly id: string }; readonly user: { readonly id: string } };

// The application declares its auth and session types once, overriding the optional ones, as TanStack Router's own Register works.
export interface Register extends Partial<{ readonly auth: SessionAuth; readonly session: SessionUser }> {}

export type RegisteredAuth = Register extends { readonly auth: infer TAuth extends SessionAuth } ? TAuth : SessionAuth;

export type RegisteredSession = Register extends { readonly session: infer TSession extends SessionUser } ? TSession : SessionUser;

export type RootRoute = ReturnType<typeof sessionRoot>;

export interface ShellQuery {
	readonly loader: (context: never) => Promise<unknown>;
	readonly matchQuery: (match: AnyRouteMatch) => { readonly atom: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>> };
	readonly queryFailures: FailureChoices["failures"];
	readonly useQuery: (...args: never) => unknown;
}

export interface ModuleParts<TRoute extends AnyRoute = AnyRoute, TShell extends ShellQuery = ShellQuery> {
	readonly crashed?: ComponentType<{ readonly crash: string }>;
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

export interface ClientModule<TRoute extends AnyRoute = AnyRoute, TShell extends ShellQuery = ShellQuery> {
	readonly connect: (clientsFor: BindContracts, connection: ModuleConnection) => ModuleParts<TRoute, TShell>;
	readonly contracts: Contracts;
}

export function clientModule<const TContracts extends Contracts, TRoute extends AnyRoute = never, TShell extends ShellQuery = never>(
	contracts: TContracts,
	connect: (clients: ContractClients<TContracts>, connection: ModuleConnection) => ModuleParts<TRoute, TShell>,
): ClientModule<TRoute, TShell>;
export function clientModule(
	contracts: Contracts,
	connect: (clients: ContractClients<Contracts>, connection: ModuleConnection) => ModuleParts,
): ClientModule {
	return { connect: (clientsFor, connection) => connect(clientsFor(contracts), connection), contracts };
}
