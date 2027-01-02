import type { Layer } from "effect";
import type { AnyModule } from "@shivaedev/contract/moduleHandlers.ts";
import type { AccountDeletion } from "@shivaedev/identity/server/AccountDeletion.ts";
import type { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import type { JobRegistration, RegisteredQueues } from "@shivaedev/jobs/server/definition.ts";
import type { AppModule } from "#AppModule.ts";
import type { appDatabase } from "#appDatabase.ts";
import type { hostCrypto } from "#hostCrypto.ts";
import type { hostHttpServices } from "#hostHttpServices.ts";
import type { Part } from "#ModuleLayer.ts";

export interface OperationServicesNotProvided<TModule extends string, TOperation extends PropertyKey, TMissing> {
	readonly missingServices: TMissing;
	readonly module: TModule;
	readonly operation: TOperation;
	readonly problem: "run or readPolicy uses services that no registration's services or ports provide and the host does not provide. A missing queue needs its worker in a registration's jobs";
}

export type ProcessServices = UserDirectory | Layer.Success<ReturnType<typeof appDatabase<never, never>> | typeof hostCrypto>;
type HostServices = ProcessServices | AccountDeletion | OauthGrants | SessionPolicy | Layer.Success<typeof hostHttpServices>;
export type Registered<TModules extends readonly AppModule[]> = Layer.Success<Extract<Part<TModules[number], "services" | "ports">, Layer.Any>>;
type Provided<TModules extends readonly AppModule[]> = Registered<TModules> | HostServices;
export type Queues<TModules extends readonly AppModule[]> = RegisteredQueues<
	Extract<Part<TModules[number], "jobs">, readonly JobRegistration[]>[number]
>;
export type Missing<TRequired, TProvided, TQueues> = Exclude<Exclude<TRequired, TProvided>, TQueues>;
type Unprovided<TDefined extends AnyModule, TProvided, TQueues> = {
	readonly [TOperation in keyof TDefined["~requires"]]: [Missing<TDefined["~requires"][TOperation], TProvided, TQueues>] extends [never]
		? never
		: OperationServicesNotProvided<TDefined["declaration"]["name"], TOperation, Missing<TDefined["~requires"][TOperation], TProvided, TQueues>>;
}[keyof TDefined["~requires"]];
// Rebuilding each problem drops the Unprovided alias, so the compiler's message shows the problem itself.
type Shown<TProblem> =
	TProblem extends OperationServicesNotProvided<infer TName, infer TOperation, infer TMissing>
		? OperationServicesNotProvided<TName, TOperation, TMissing>
		: never;
type ModuleProblems<TModule, TProvided, TQueues> = TModule extends { readonly module: infer TDefined extends AnyModule }
	? Shown<Unprovided<TDefined, TProvided, TQueues>>
	: never;

// Replacements stay out: they override ports, and a generic replacements Layer would defer the check until it refused every list.
export type ProvidedModules<TModules extends readonly AppModule[]> = number extends TModules["length"]
	? unknown
	: [ModuleProblems<TModules[number], Provided<TModules>, Queues<TModules>>] extends [never]
		? unknown
		: ModuleProblems<TModules[number], Provided<TModules>, Queues<TModules>>;
