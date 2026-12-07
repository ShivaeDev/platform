import { Context, type Effect } from "effect";
import type { Rpc, RpcMiddleware } from "effect/rpc";
import { type Contract, declaredGroup } from "#contract.ts";
import type { ModuleRequirements, ModuleServices, NameProof } from "#moduleProof.ts";
import type { CommandShape, QueryShape } from "#operation.ts";
import type { OperationRpc } from "#operationRpc.ts";
import type { ReadPolicyGuard } from "#ReadPolicyGuard.ts";
import type { changesRpc } from "#serverMetadata.ts";
import type { SubjectDeclaration, WithSubject } from "#subject.ts";
import { type Wire, type WiredAll, wired } from "#wire.ts";

export class DefinedModule extends Context.Service<DefinedModule, string>()("@shivaedev/contract/DefinedModule") {}

export type ModuleOperation = (QueryShape | CommandShape) & { readonly run: (payload: never) => Effect.Effect<unknown, unknown, unknown> };

type QueriesOf<TOperations extends readonly (QueryShape | CommandShape)[]> = readonly Extract<TOperations[number], { readonly kind: "query" }>[];
type CommandsOf<TOperations extends readonly (QueryShape | CommandShape)[]> = readonly Extract<TOperations[number], { readonly kind: "command" }>[];

// The module's handlers provide every service its operations use, read policies included, so its RPCs require none.
type Served<TRpc> =
	TRpc extends Rpc.Rpc<infer TTag, infer TPayload, infer TSuccess, infer TError, infer TMiddleware, infer _TRequires>
		? Rpc.Rpc<TTag, TPayload, TSuccess, TError, TMiddleware, never>
		: never;

type WithMiddleware<TRpcs extends Rpc.Any, TMiddleware extends RpcMiddleware.AnyService> = [TMiddleware] extends [never]
	? TRpcs
	: Rpc.AddMiddleware<TRpcs, TMiddleware>;

export type ModuleContract<
	TName extends string,
	TOperations extends readonly (QueryShape | CommandShape)[],
	TMiddleware extends RpcMiddleware.AnyService = never,
	TSubject extends SubjectDeclaration | undefined = undefined,
	TScope extends "session" | undefined = undefined,
> = Contract<
	TName,
	QueriesOf<TOperations>,
	CommandsOf<TOperations>,
	WithMiddleware<
		WithSubject<
			Served<
				| OperationRpc<TName, TOperations[number]>
				| Rpc.AddMiddleware<ReturnType<typeof changesRpc<TName, QueriesOf<TOperations>>>, typeof ReadPolicyGuard>
			>,
			TSubject
		>,
		TMiddleware
	>,
	readonly [],
	TScope
>;

export type Module<
	TName extends string,
	TOperations extends readonly ModuleOperation[],
	TRequirements extends ModuleServices,
	TMiddleware extends RpcMiddleware.AnyService = never,
	TSubject extends SubjectDeclaration | undefined = undefined,
	TScope extends "session" | undefined = undefined,
> = ModuleContract<TName, TOperations, TMiddleware, TSubject, TScope> & {
	// The services each operation needs, inferred from its run and read policy. Like Rpc's ~requires, it exists only in the type.
	readonly "~requires": TRequirements;
};

export interface ModuleDefinition<
	TName extends string,
	TOperations extends readonly ModuleOperation[],
	TMiddleware extends RpcMiddleware.AnyService,
	TSubject extends SubjectDeclaration | undefined,
	TScope extends "session" | undefined,
	TWire extends Wire,
> {
	readonly keyScope?: TScope;
	readonly middleware?: TMiddleware;
	readonly name: TName & NoInfer<NameProof<TOperations, TWire>>;
	readonly operations: TOperations;
	readonly subject?: TSubject;
	readonly unavailable?: string;
	readonly wire: TWire;
}

export function defineModule<
	const TName extends string,
	const TOperations extends readonly ModuleOperation[],
	const TWire extends Wire,
	TMiddleware extends RpcMiddleware.AnyService = never,
	const TSubject extends SubjectDeclaration | undefined = undefined,
	const TScope extends "session" | undefined = undefined,
>(
	definition: ModuleDefinition<TName, TOperations, TMiddleware, TSubject, TScope, TWire>,
): Module<
	TName,
	WiredAll<TOperations, TWire> & readonly ModuleOperation[],
	ModuleRequirements<TOperations, TMiddleware, TSubject>,
	TMiddleware,
	TSubject,
	TScope
>;
export function defineModule(definition: {
	readonly keyScope?: "session";
	readonly middleware?: RpcMiddleware.AnyService;
	readonly name: string;
	readonly operations: readonly ModuleOperation[];
	readonly subject?: SubjectDeclaration;
	readonly unavailable?: string;
	readonly wire: Wire;
}): unknown {
	const { unavailable } = definition;
	const operations = definition.operations.map((operation) =>
		wired(
			operation.unavailable === undefined && unavailable !== undefined ? { ...operation, unavailable } : operation,
			definition.wire[operation.name],
		),
	);
	const group = declaredGroup(definition.name, {
		annotations: Context.make(DefinedModule, definition.name),
		commands: operations.filter((operation) => operation.kind === "command"),
		queries: operations.filter((operation) => operation.kind === "query"),
		...(definition.keyScope === undefined ? {} : { keyScope: definition.keyScope }),
		...(definition.subject === undefined ? {} : { subject: definition.subject }),
	});
	return definition.middleware === undefined ? group : group.middleware(definition.middleware);
}
