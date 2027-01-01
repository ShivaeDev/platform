import { Effect } from "effect";
import { PushChoices } from "#server/PushChoices.ts";

export interface Choice {
	// Left out by whoever only turns the kind on or off, which leaves this as it was.
	readonly silent?: boolean | undefined;
	readonly wanted: boolean;
}

export const chooseKind = Effect.fn("Push.chooseKind")(function* (owner: string, kind: string, { silent, wanted }: Choice) {
	yield* (yield* PushChoices).upsert(
		{ kind, owner, silent: silent ?? false, wanted },
		{ updateColumns: silent === undefined ? ["wanted"] : ["silent", "wanted"] },
	);
});
