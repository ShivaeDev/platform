import { Effect, Layer, type Schema } from "effect";
import { Rpc, RpcGroup, RpcSchema } from "effect/rpc";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import type { Declared } from "#contract.ts";
import type { ModuleServices } from "#moduleProof.ts";
import type { CommandShape, QueryShape, StreamShape } from "#operation.ts";
import type { RpcsOf } from "#RpcsOf.ts";
import { checkPolicy, signedIn } from "#readPolicy.ts";
import { ServedReadPolicy } from "#servedReadPolicy.ts";

export interface AnyModule {
	readonly "~requires": ModuleServices;
	readonly application: { readonly requests: ReadonlyMap<string, Rpc.Any> };
	readonly declaration: Declared<string, readonly QueryShape[], readonly CommandShape[], readonly StreamShape[]>;
}

export type ModuleHandlers<TModule extends AnyModule> = Layer.Layer<
	Rpc.ToHandler<RpcsOf<TModule["application"]>>,
	never,
	TModule["~requires"][keyof TModule["~requires"]]
>;

type Runnable = (payload: unknown) => Effect.Effect<unknown, unknown, unknown>;

function runOf(operation: QueryShape | CommandShape): Runnable | undefined {
	const run: unknown = Reflect.get(operation, "run");
	return typeof run === "function" ? (payload) => Reflect.apply(run, operation, [payload]) : undefined;
}

function spanOwner(name: string) {
	return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}

function served(operation: QueryShape | CommandShape, run: Runnable, span: string) {
	return (payload: unknown) =>
		Effect.gen(function* () {
			if (operation.kind === "query" && operation.readPolicy === signedIn) {
				yield* checkPolicy(operation, payload).pipe(Effect.provideService(ReadRecorder, ReadRecorder.defaultValue()));
			}
			return yield* run(payload);
		}).pipe(Effect.withSpan(span));
}

type EffectRpc = Rpc.Rpc<string, Schema.Top, Schema.Top, Schema.Top>;

// An erased Rpc's `any` success schema selects the stream branch of Rpc.ResultFrom, which an Effect handler cannot satisfy.
function isEffectRpc(rpc: Rpc.Any | undefined): rpc is EffectRpc {
	return Rpc.isRpc(rpc) && !RpcSchema.isStreamSchema(rpc.successSchema);
}

export function moduleHandlers<TModule extends AnyModule>(module: TModule): ModuleHandlers<TModule>;
export function moduleHandlers({ application, declaration }: AnyModule): Layer.Layer<Rpc.Handler<string>, never, unknown> {
	const layers = [...declaration.queries, ...declaration.commands].map((operation): Layer.Layer<Rpc.Handler<string>, never, unknown> => {
		const tag = `${declaration.name}.${operation.name}`;
		const rpc = application.requests.get(tag);
		const run = runOf(operation);
		if (!isEffectRpc(rpc) || run === undefined) {
			return Layer.effectContext(Effect.die(new Error(`Module ${declaration.name} cannot serve ${tag}: it has no RPC or no run`)));
		}
		const handler = RpcGroup.make(rpc).toLayerHandler(tag, served(operation, run, `${spanOwner(declaration.name)}.${operation.name}`));
		return operation.kind === "query" && operation.readPolicy !== undefined
			? handler.pipe(Layer.provide(Layer.succeed(ServedReadPolicy, true)))
			: handler;
	});
	return Layer.mergeAll(Layer.empty, ...layers);
}
