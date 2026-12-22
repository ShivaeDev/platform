import { Effect } from "effect";
import type { World } from "#test/notes/story.ts";

export function appVerbs({ parts: { broken } }: World) {
	return {
		breaksIts: (part: Parameters<typeof broken.add>[0]) => Effect.sync(() => broken.add(part)),
		isFixed: () => Effect.sync(() => broken.clear()),
	};
}
