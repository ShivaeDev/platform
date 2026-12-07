import { Effect, Layer } from "effect";
import type { RunRequirement } from "@shivaedev/test/types.ts";
import { storyKit } from "#server/storyKit.ts";
import { noteLifetime } from "#test/lifetimeLog.ts";

export function conditionalKit(runIf: RunRequirement, name = "bakery") {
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

export const MET: RunRequirement = { configured: true, requirement: "set BAKERY_OVEN to bake" };
export const UNMET: RunRequirement = { configured: false, requirement: "set BAKERY_OVEN to bake" };
