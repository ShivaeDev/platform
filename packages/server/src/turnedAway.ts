import { Effect, Option } from "effect";
import { Headers } from "effect/http";
import type { Rpc, RpcGroup, RpcServer } from "effect/rpc";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { resolveSession } from "@shivaedev/identity/server/session.ts";

// Effect answers such a call without a word on the server, so an installed app that is older than the server would fail unnoticed.
export const turnedAway = Effect.fnUntraced(function* <R extends Rpc.Any>({ requests }: RpcGroup.RpcGroup<R>) {
	const policy = yield* Effect.serviceOption(SessionPolicy);
	const signedIn = Effect.fnUntraced(function* (headers: Headers.Input, operation: string) {
		if (Option.isNone(policy)) {
			return true;
		}
		const session = yield* resolveSession(Headers.fromInput(headers), operation).pipe(
			Effect.provideService(SessionPolicy, policy.value),
			Effect.option,
		);
		return Option.isSome(Option.flatten(session));
	});
	return Effect.fnUntraced(function* ({ message, request: { headers, tag } }: RpcServer.InvalidRequest) {
		// The Errors page has one entry for each operation. A stranger can make up names, so only a signed-in caller's unknown name gets its own.
		const named = requests.has(tag) || (yield* signedIn(headers, tag));
		yield* Effect.logError("Turned away a call that this version of the app does not take", { reason: message }).pipe(
			Effect.annotateLogs(named ? { "rpc.method": tag } : {}),
		);
	});
});
