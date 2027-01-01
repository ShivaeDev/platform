import { Effect } from "effect";
import { PushChoices } from "#server/PushChoices.ts";

// Only what the person chose. A kind that is not in it is as the app starts it.
export const choicesOf = Effect.fn("Push.choicesOf")(function* (owner: string) {
	const chosen = yield* (yield* PushChoices).findMany({ where: { owner } });
	return new Map(chosen.map(({ kind, silent, wanted }) => [kind, { silent, wanted }]));
});
