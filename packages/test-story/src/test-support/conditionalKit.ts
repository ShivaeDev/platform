import { Effect, Layer } from "effect";
import type { RunCondition } from "#server/runCondition.ts";
import { storyKit } from "#server/storyKit.ts";
import { noteLifetime } from "#test/lifetimeLog.ts";

export function conditionalKit(runIf: RunCondition, name = "bakery") {
	const kit = storyKit({
		around: (effect) => noteLifetime("around").pipe(Effect.andThen(effect)),
		*create() {
			yield* noteLifetime("create");
			return {};
		},
		layer: Layer.effectDiscard(noteLifetime("layer")),
		name,
		runIf,
		stages: ["pantry"],
		verbs: () => ({ recordsBody: () => noteLifetime("body") }),
	});
	const given = [kit.trait("pantry", "records setup", () => noteLifetime("trait"))];
	return { given, kit };
}
