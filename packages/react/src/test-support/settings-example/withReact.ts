import { Effect } from "effect";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";

export function withReact<A, E>(effect: Effect.Effect<A, E>) {
	return Effect.promise(async () => await reactAct(async () => await Effect.runPromise(effect)));
}
