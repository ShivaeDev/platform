import { Effect } from "effect";
import { Mount } from "effect/ui";

// Ends once the element can be seen.
export const appears = Mount.make("Appears", {}, (node: Element) =>
	Effect.callback<void>((resume) => {
		const observer = new IntersectionObserver(([entry]) => {
			if (entry?.isIntersecting === true) {
				resume(Effect.void);
			}
		});
		observer.observe(node);
		return Effect.sync(() => observer.disconnect());
	}),
);
