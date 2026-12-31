import { Effect, Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Notices } from "#ui/Notices.ts";
import { landing, PageRegistry } from "#ui/visitor.ts";

// Tells whoever has just left what came of it.
export const landingNotice: Layer.Layer<never, never, AtomRegistry.AtomRegistry | Notices | PageRegistry> = Layer.effectDiscard(
	Effect.gen(function* () {
		const page = yield* PageRegistry;
		const notices = yield* Notices;
		const message = page.get(landing);
		if (message !== undefined) {
			page.set(landing, undefined);
			yield* notices.post({ id: "landing", kind: "success", message });
		}
	}),
);
