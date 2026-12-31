import type { Effect, Layer } from "effect";
import type { OpenSessions } from "@shivaedev/identity/server/OpenSessions.ts";
import type { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import type { JobRegistration, RegisteredQueues, RegistrationRequirements } from "@shivaedev/jobs/server/definition.ts";
import type { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import type { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import type { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import type { appDatabase } from "#appDatabase.ts";
import type { HostModels } from "#HostModels.ts";
import type { hostCrypto } from "#hostCrypto.ts";
import type { HostJob } from "#hostJobs.ts";

type AnyEffect = Effect.Effect<unknown, unknown, unknown>;
export type Part<T, TKey extends PropertyKey> = T extends unknown ? (TKey extends keyof T ? Exclude<T[TKey], undefined> : never) : never;
export type LayerPart<T, TKey extends PropertyKey> = Extract<Part<T, TKey>, Layer.Any>;
export type ModulesOf<TApp> = Effect.Success<Extract<Part<TApp, "modules">, AnyEffect>>;

type Migrations<TApp> = Part<ModulesOf<TApp>, "migrations">;
type Components<TApp> = Part<Migrations<TApp>, "components"> extends readonly (infer TComponent)[] ? TComponent : never;
type WithJobs<TApp, TGiven> = [Part<TApp, "jobs">] extends [never] ? never : TGiven;
type JobsTableErrors<TApp> = WithJobs<TApp, Effect.Error<ReturnType<typeof pgBossSchema>["apply" | "pending"]>>;
export type ModuleJobs<TApp> = Extract<Part<ModulesOf<TApp>, "jobs">, readonly JobRegistration[]>[number];
type JobsClient<TApp> = WithJobs<TApp, ReturnType<typeof pgBossLayer>>;
type ComponentSteps<TApp> = Extract<Part<Components<TApp>, "apply" | "pending">, AnyEffect>;
type Loader<TApp> = Extract<Part<Migrations<TApp>, "loader">, AnyEffect>;
export type JobsDescribed<TApp> = [Part<TApp, "jobs">] extends [never]
	? [ModuleJobs<TApp> | Part<TApp, "auth">] extends [never]
		? unknown
		: { readonly "Modules with jobs, and auth, need jobs in the description": never }
	: unknown;

export type DescribedDatabaseLayer<TApp> = ReturnType<
	typeof appDatabase<Effect.Services<Loader<TApp> | ComponentSteps<TApp>>, Effect.Error<ComponentSteps<TApp>> | JobsTableErrors<TApp>>
>;
export type HostGiven = Layer.Success<typeof hostCrypto> | HostModels;

// What each step of a process can use from the steps before it, in the order in which describedServices builds them.
type Opened<TApp> = HostGiven | Layer.Success<LayerPart<TApp, "preflight">> | Layer.Success<DescribedDatabaseLayer<TApp>>;
type Replaced<TApp> = Opened<TApp> | Layer.Success<LayerPart<TApp, "replacements">>;
type Directory<TAuth> = TAuth extends { readonly roles: object } ? OpenSessions | UserDirectory : [TAuth] extends [never] ? never : OpenSessions;
type Queued<TApp> =
	Replaced<TApp> | Layer.Success<JobsClient<TApp>> | WithJobs<TApp, RegisteredQueues<ModuleJobs<TApp>>> | Directory<Part<TApp, "auth">>;
export type Served<TApp> = Queued<TApp> | Layer.Success<LayerPart<ModulesOf<TApp>, "services">>;

type JobServices<TApp> = LayerPart<Part<TApp, "jobs">, "services">;
type JobRequirements<TApp> = WithJobs<TApp, RegistrationRequirements<ModuleJobs<TApp> | HostJob>>;
export type RunningServices<TApp> = Exclude<
	Layer.Services<JobServices<TApp>> | Exclude<JobRequirements<TApp>, Layer.Success<JobServices<TApp>>>,
	Served<TApp>
>;
export type RunningErrors<TApp> = Layer.Error<JobServices<TApp>> | WithJobs<TApp, Layer.Error<ReturnType<typeof queueLayer>>>;

export type ProcessServices<TApp> =
	| Exclude<Layer.Services<LayerPart<TApp, "preflight">>, HostGiven>
	| Exclude<Layer.Services<DescribedDatabaseLayer<TApp>>, HostGiven | Layer.Success<LayerPart<TApp, "preflight">>>
	| Exclude<Layer.Services<LayerPart<TApp, "replacements">>, Opened<TApp>>
	| Exclude<Layer.Services<LayerPart<ModulesOf<TApp>, "services">>, Queued<TApp>>;
export type ProcessErrors<TApp> =
	| Effect.Error<Extract<Part<TApp, "modules">, AnyEffect>>
	| Layer.Error<
			DescribedDatabaseLayer<TApp> | LayerPart<ModulesOf<TApp>, "services"> | JobsClient<TApp> | LayerPart<TApp, "preflight" | "replacements">
	  >
	| WithJobs<TApp, Layer.Error<ReturnType<typeof queueLayer>>>;
