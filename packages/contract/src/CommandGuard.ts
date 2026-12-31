import { Context, Effect, Layer, Option } from "effect";
import { type Rpc, type RpcGroup, RpcMiddleware } from "effect/rpc";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import type { SyncToken } from "@shivaedev/changes/syncToken.ts";
import { prependMiddleware } from "#prependMiddleware.ts";
import { CurrentViewer } from "#readPolicy.ts";
import { CommandInvalidation } from "#serverMetadata.ts";
import { syncToken } from "#syncHeader.ts";

export type CommandBoundary = <A, E, R>(
	effect: Effect.Effect<A, E, R>,
	keys: (result: A) => readonly unknown[],
	sync?: SyncToken,
) => Effect.Effect<A, E, R>;

export class CommandGuard extends RpcMiddleware.Service<CommandGuard>()("@shivaedev/contract/CommandGuard") {}

export function commandGuardLayer(boundary: CommandBoundary): Layer.Layer<CommandGuard> {
	return Layer.succeed(CommandGuard, (effect, { rpc, payload, headers }) => {
		const declaration = Context.getOption(rpc.annotations, CommandInvalidation);
		return Option.isNone(declaration)
			? effect
			: Effect.gen(function* () {
					const viewer = yield* CurrentViewer;
					return yield* boundary(effect, (result) => invalidationKeys(declaration.value.invalidates(payload, result, viewer)), syncToken(headers));
				});
	});
}

export function guardCommands<R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>) {
	return prependMiddleware(group.middleware(CommandGuard), CommandGuard.key);
}
