import { Context, type Effect, Schema } from "effect";
import { Rpc, type RpcSchema } from "effect/rpc";
import { GeneratedSuccess } from "@shivaedev/errors/GeneratedSuccess.ts";
import { changesSuccess } from "#changesSuccess.ts";
import type { QueryServices } from "#contract.ts";
import type { CommandShape, QueryShape, StreamShape } from "#operation.ts";
import { MissingReadPolicy, QueryReadDenied } from "#readPolicyErrors.ts";
import { resolveQueries } from "#resolveQueries.ts";
import { WebSocketRequired } from "#WebSocketRequired.ts";

export class QueryDefinition extends Context.Service<QueryDefinition, { readonly definition: QueryShape }>()("@shivaedev/contract/QueryDefinition") {}
export interface QueryRequest<E = unknown, R = unknown> {
	readonly payload: unknown;
	readonly query: QueryShape<E, R>;
}
export class ChangesQueries extends Context.Service<
	ChangesQueries,
	{
		readonly queries: readonly QueryShape[];
		readonly resolve: (references: readonly QueryReference[]) => Effect.Effect<readonly QueryRequest[]>;
	}
>()("@shivaedev/contract/ChangesQueries") {}

export class CommandInvalidation extends Context.Service<CommandInvalidation, { readonly invalidates: CommandShape["invalidates"] }>()(
	"@shivaedev/contract/CommandInvalidation",
) {}

export class OpenToGuests extends Context.Service<OpenToGuests, true>()("@shivaedev/contract/OpenToGuests") {}

export interface QueryReference {
	readonly payload: unknown;
	readonly query: string;
}

type ReferenceSchema<TQuery extends QueryShape> = TQuery extends QueryShape
	? Schema.Struct<{ query: Schema.Literal<TQuery["name"]>; payload: TQuery["payload"] }>
	: never;

function referenceSchemas<const TQueries extends readonly QueryShape[]>(
	queries: TQueries,
): Schema.$Array<Schema.Union<readonly ReferenceSchema<TQueries[number]>[]>>;
function referenceSchemas(queries: readonly QueryShape[]) {
	return Schema.Array(Schema.Union(queries.map((query) => Schema.Struct({ payload: query.payload, query: Schema.Literal(query.name) }))));
}

type ChangesError<TQueries extends readonly QueryShape[]> = Schema.Union<
	readonly [typeof MissingReadPolicy, typeof QueryReadDenied, typeof WebSocketRequired, ...TQueries[number]["error"][]]
>;

export function changesRpc<const TName extends string, const TQueries extends readonly QueryShape[]>(
	name: TName,
	queries: TQueries,
): Rpc.Rpc<
	`${TName}.$changes`,
	Schema.Struct<{ queries: ReturnType<typeof referenceSchemas<TQueries>> }>,
	RpcSchema.Stream<ReturnType<typeof changesSuccess<TQueries>>, ChangesError<TQueries>>,
	Schema.Never,
	never,
	QueryServices<TQueries[number]>
>;
export function changesRpc(name: string, queries: readonly QueryShape[]) {
	return Rpc.make(`${name}.$changes`, {
		error: Schema.Union([MissingReadPolicy, QueryReadDenied, WebSocketRequired, ...queries.map((query) => query.error)]),
		payload: { queries: referenceSchemas(queries) },
		stream: true,
		success: changesSuccess(queries),
	}).annotate(ChangesQueries, { queries, resolve: (references) => resolveQueries(queries, references) });
}

function kindAnnotations(operation: QueryShape | CommandShape | StreamShape) {
	if (operation.kind === "command") {
		return Context.make(CommandInvalidation, { invalidates: operation.invalidates });
	}
	return operation.kind === "query" ? Context.make(QueryDefinition, { definition: operation }) : Context.empty();
}
export function operationAnnotations(operation: QueryShape | CommandShape | StreamShape) {
	const kind = kindAnnotations(operation);
	const annotations = operation.guests === true ? Context.add(kind, OpenToGuests, true) : kind;
	return operation.generatedSuccess === true ? Context.add(annotations, GeneratedSuccess, true) : annotations;
}
