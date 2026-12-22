import { Effect } from "effect";
import { defineRule } from "#rule.ts";
import { packageFindings } from "#rules/packageFindings.ts";
import { unsafeFindings } from "#rules/unsafeFindings.ts";

export const contextCapture = defineRule({
	check: (inputs) => Effect.map(packageFindings(inputs, "effect/context-capture"), unsafeFindings),
	description:
		"Core code yields dependencies and the caller rather than re-providing captured contexts with Effect.provideContext, runPromiseWith, runForkWith or the Context overload of provide. Contexts assembled from Layers at composition roots and fully provided application harnesses are accepted. Runtime bridges belong in adapters/ or test-support/.",
	id: "effect/context-capture",
	needs: "type-checker",
	registrable: false,
});
