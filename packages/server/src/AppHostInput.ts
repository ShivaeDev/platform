import type { Effect } from "effect";
import type { Rpc } from "effect/rpc";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AppDatabaseOptions, DatabaseConfig } from "#appDatabase.ts";
import type { AppHttpHostOptions } from "#appHost.ts";
import type { HostCoreOptions, HostPolicy, HostRouteRequirements, HostRoutes } from "#hostOptions.ts";
import type { HostPreflight } from "#hostPreflight.ts";

export type AppHostInput<
	TRpcs extends Rpc.Any,
	THandlers,
	THandlerError,
	THandlerRequirements,
	TServices = never,
	TServiceError = never,
	TServiceRequirements = never,
	TMigrations = never,
	TApplicationError = never,
	TApplicationRequirements = never,
	TPreflight = never,
	TPreflightError = never,
	TPreflightRequirements = never,
	TRouteError = never,
	TRouteRequirements = HostRouteRequirements,
	TMigrationError = never,
	TRequestServices = never,
	TRequestRequirements = never,
	TSessions extends SessionPolicy = never,
> = HostPreflight<TPreflight, TPreflightError, TPreflightRequirements> &
	(
		| (Omit<AppDatabaseOptions<TMigrations, TMigrationError>, "config"> & {
				// The host masks these names from the application Effect's first line, so the options it returns cannot list them again.
				readonly config?: DatabaseConfig & { readonly sensitiveKeys?: readonly string[] };
				readonly application: Effect.Effect<
					AppHttpHostOptions<
						TRpcs,
						THandlers,
						THandlerError,
						THandlerRequirements,
						TServices,
						TServiceError,
						TServiceRequirements,
						never,
						never,
						never,
						TRouteError,
						TRouteRequirements,
						TRequestServices,
						TRequestRequirements,
						TSessions
					> & { readonly config?: { readonly sensitiveKeys?: never } },
					TApplicationError,
					TApplicationRequirements
				>;
		  } & DeferredHostOptions)
		| (HostCoreOptions<
				TRpcs,
				THandlers,
				THandlerError,
				THandlerRequirements,
				TServices,
				TServiceError,
				TServiceRequirements,
				TRequestServices,
				TRequestRequirements
		  > &
				HostRoutes<TRouteError, TRouteRequirements> &
				HostPolicy<TSessions> &
				(AppDatabaseOptions<TMigrations, TMigrationError> | { readonly migrations?: undefined }) & { readonly application?: never })
	);

// The deferred host serves only the HTTP options its application Effect returns, so the same options beside it are refused rather than ignored.
type DeferredHostOptions = Readonly<Partial<Record<Exclude<keyof AppHttpHostOptions, "config" | "migrations" | "preflight">, never>>>;

export type AppHostOptions<
	TRpcs extends Rpc.Any = never,
	THandlers = never,
	THandlerError = never,
	THandlerRequirements = never,
	TServices = never,
	TServiceError = never,
	TServiceRequirements = never,
	TMigrations = never,
	TPreflight = never,
	TPreflightError = never,
	TPreflightRequirements = never,
	TRouteError = never,
	TRouteRequirements = HostRouteRequirements,
	TMigrationError = never,
	TRequestServices = never,
	TRequestRequirements = never,
> = HostPreflight<TPreflight, TPreflightError, TPreflightRequirements> &
	HostCoreOptions<
		TRpcs,
		THandlers,
		THandlerError,
		THandlerRequirements,
		TServices,
		TServiceError,
		TServiceRequirements,
		TRequestServices,
		TRequestRequirements
	> &
	HostRoutes<TRouteError, TRouteRequirements> &
	HostPolicy & {
		readonly migrations: AppDatabaseOptions<TMigrations, TMigrationError>["migrations"];
		readonly postgresSettings: AppDatabaseOptions["postgresSettings"];
		readonly config?: AppDatabaseOptions["config"];
		readonly policy?: undefined;
	};

export type AppLocalHostOptions<
	TRpcs extends Rpc.Any = never,
	THandlers = never,
	THandlerError = never,
	THandlerRequirements = never,
	TServices = never,
	TServiceError = never,
	TServiceRequirements = never,
	TMigrations = never,
	TPreflight = never,
	TPreflightError = never,
	TPreflightRequirements = never,
	TRouteError = never,
	TRouteRequirements = HostRouteRequirements,
	TMigrationError = never,
	TRequestServices = never,
	TRequestRequirements = never,
> = HostPreflight<TPreflight, TPreflightError, TPreflightRequirements> &
	HostCoreOptions<
		TRpcs,
		THandlers,
		THandlerError,
		THandlerRequirements,
		TServices,
		TServiceError,
		TServiceRequirements,
		TRequestServices,
		TRequestRequirements
	> &
	HostRoutes<TRouteError, TRouteRequirements> & {
		readonly migrations: AppDatabaseOptions<TMigrations, TMigrationError>["migrations"];
		readonly postgresSettings: AppDatabaseOptions["postgresSettings"];
		readonly config?: AppDatabaseOptions["config"];
		readonly policy: "loopback";
		readonly sessions?: never;
	};
