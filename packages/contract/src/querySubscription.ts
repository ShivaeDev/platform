import { Context, Effect, Option } from "effect";
import type { Rpc } from "effect/rpc";
import type { Key } from "@shivaedev/changes/keys.ts";
import type { Viewer } from "#readPolicy.ts";
import { ChangesQueries, type QueryReference, type QueryRequest } from "#serverMetadata.ts";

export type QueryRerun<E = unknown, R = never> = (request: QueryRequest) => Effect.Effect<unknown, E, R>;

export interface QuerySubscription<E = never, R = never> {
	readonly keys: readonly Key[];
	readonly refresh?: Effect.Effect<Context.Context<never>, E, R>;
	readonly request: QueryRequest;
	readonly syncClient?: string | undefined;
}

export const querySubscription = Effect.fnUntraced(function* (rpc: Rpc.Any, { payload, query: name }: QueryReference, viewer: Option.Option<Viewer>) {
	const changes = Context.getOption(rpc.annotations, ChangesQueries);
	if (Option.isNone(changes)) {
		return yield* Effect.die(
			new Error(`${rpc._tag} carries no changes queries.\nhelp: Subscribe through the $changes RPC that changesRpc declares.`),
		);
	}
	const query = changes.value.queries.find((candidate) => candidate.name === name);
	if (query === undefined) {
		return yield* Effect.die(new Error(`Unknown query: ${name}`));
	}
	return { keys: query.reads(payload, viewer), request: { payload, query } } satisfies QuerySubscription;
});
