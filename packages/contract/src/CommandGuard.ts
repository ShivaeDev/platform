import { Context, Effect, Layer, Option, Ref } from "effect";
import { type Rpc, type RpcGroup, RpcMiddleware } from "effect/rpc";
import { invalidationKeys, type Key } from "@shivaedev/changes/keys.ts";
import type { SyncToken } from "@shivaedev/changes/syncToken.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { CommandResultKeys } from "#CommandResultKeys.ts";
import { prependMiddleware } from "#prependMiddleware.ts";
import { ACCOUNT_NEEDED, CurrentViewer, isGuest } from "#readPolicy.ts";
import { CommandInvalidation, OpenToGuests } from "#serverMetadata.ts";
import { syncToken } from "#syncHeader.ts";

export type CommandBoundary = <A, E, R>(
	effect: Effect.Effect<A, E, R>,
	keys: (result: A) => readonly unknown[],
	sync?: SyncToken,
) => Effect.Effect<A, E, R>;

export class CommandGuard extends RpcMiddleware.Service<CommandGuard>()("@shivaedev/contract/CommandGuard", { error: Forbidden }) {}

export function commandGuardLayer(boundary: CommandBoundary): Layer.Layer<CommandGuard> {
	return Layer.succeed(CommandGuard, (effect, { rpc, payload, headers }) => {
		const declaration = Context.getOption(rpc.annotations, CommandInvalidation);
		return Option.isNone(declaration)
			? effect
			: Effect.gen(function* () {
					const viewer = yield* CurrentViewer;
					if (isGuest(viewer) && Option.isNone(Context.getOption(rpc.annotations, OpenToGuests))) {
						return yield* new Forbidden({ message: ACCOUNT_NEEDED });
					}
					const keys = yield* Ref.make<readonly Key[]>([]);
					const completed = effect.pipe(
						Effect.provideService(CommandResultKeys, keys),
						Effect.flatMap((result) => Effect.map(Ref.get(keys), (extra) => ({ extra, result }))),
					);
					const published = yield* boundary(
						completed,
						({ extra, result }) => invalidationKeys([...declaration.value.invalidates(payload, result, viewer), ...extra]),
						syncToken(headers),
					);
					return published.result;
				});
	});
}

export function guardCommands<R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>) {
	return prependMiddleware(group.middleware(CommandGuard), CommandGuard.key);
}
