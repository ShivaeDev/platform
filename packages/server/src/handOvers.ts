import { Effect } from "effect";
import { callerContext } from "@shivaedev/changes/adapters/callerContext.ts";
import type { AppModule } from "#AppModule.ts";

// What the call brings wins, as in Effect's own RpcServer, so a hand-over keeps the deletion's span and scope instead of those of the start.
export const handOvers = Effect.fnUntraced(function* (modules: readonly AppModule[]) {
	const onCaller = yield* callerContext<unknown>();
	return modules.flatMap(({ beforeAccountDeletion }) =>
		beforeAccountDeletion === undefined ? [] : [(userId: string) => onCaller(beforeAccountDeletion(userId))],
	);
});
