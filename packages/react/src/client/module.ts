import type { AnyRoute, AnyRouteMatch } from "@tanstack/react-router";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { ReactNode } from "react";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { ContractClients, Contracts, ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import type { adminLayoutRoute } from "#client/adminLayoutRoute.ts";
import type { FailureChoices } from "#client/failures.ts";
import type { sessionRoot } from "#client/sessionRoot.ts";

export interface SessionAuth {
	readonly signOut: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;
}

export type SessionUser = PermissionSession & { readonly user: { readonly id: string } };

// The application declares its auth and session types once, overriding the optional ones, as TanStack Router's own Register works.
export interface Register extends Partial<{ readonly auth: SessionAuth; readonly session: SessionUser }> {}

export type RegisteredAuth = Register extends { readonly auth: infer TAuth extends SessionAuth } ? TAuth : SessionAuth;

export type RegisteredSession = Register extends { readonly session: infer TSession extends SessionUser } ? TSession : SessionUser;

export type RootRoute = ReturnType<typeof sessionRoot>;

export interface AdminNavigation {
	readonly id: string;
	readonly route: { readonly path: string; readonly detail?: string; readonly permission: Permission; readonly title: string };
}

export type AdminLayoutRoute = ReturnType<typeof adminLayoutRoute>;

export interface AdminParts<TRoute extends AnyRoute = AnyRoute> {
	readonly pages: readonly AdminNavigation[];
	readonly routes?: (layout: AdminLayoutRoute) => readonly TRoute[];
}

export interface ShellQuery {
	readonly loader: (context: never) => Promise<unknown>;
	readonly matchQuery: (match: AnyRouteMatch) => { readonly atom: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>> };
	readonly queryFailures: FailureChoices["failures"];
	readonly useQuery: (...args: never) => unknown;
}

export interface ModuleParts<TRoute extends AnyRoute = AnyRoute, TShell extends ShellQuery = ShellQuery, TAdminRoute extends AnyRoute = TRoute> {
	readonly admin?: AdminParts<TAdminRoute>;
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

export interface ClientModule<TRoute extends AnyRoute = AnyRoute, TShell extends ShellQuery = ShellQuery, TAdminRoute extends AnyRoute = TRoute> {
	readonly connect: (clientsFor: BindContracts, connection: ModuleConnection) => ModuleParts<TRoute, TShell, TAdminRoute>;
	readonly contracts: Contracts;
}

export function clientModule<
	const TContracts extends Contracts,
	TRoute extends AnyRoute = never,
	TShell extends ShellQuery = never,
	TAdminRoute extends AnyRoute = never,
>(
	contracts: TContracts,
	connect: (clients: ContractClients<TContracts>, connection: ModuleConnection) => ModuleParts<TRoute, TShell, TAdminRoute>,
): ClientModule<TRoute, TShell, TAdminRoute> {
	return { connect: (clientsFor, connection) => connect(clientsFor(contracts), connection), contracts };
}
