import { Context, Effect, Option } from "effect";
import type { Rpc } from "effect/rpc";

// Only a handler built by moduleHandlers carries this mark, and it checks the policy itself, so the guard's check stays with a hand-written one.
export class ServedReadPolicy extends Context.Service<ServedReadPolicy, true>()("@shivaedev/contract/ServedReadPolicy") {}

function isMarked(context: Context.Context<never>) {
	return Option.isSome(Context.getOption(context, ServedReadPolicy));
}

// A call's middleware runs in its handler's context; a live rerun finds the query's handler by its RPC.
export function servesReadPolicy(rpc: Rpc.Any) {
	return Effect.map(
		Effect.context<never>(),
		(request) =>
			isMarked(request)
			|| Option.exists(Context.getOption(request, Context.Service<Rpc.Handler<string>>(rpc.key)), ({ context }) => isMarked(context)),
	);
}
