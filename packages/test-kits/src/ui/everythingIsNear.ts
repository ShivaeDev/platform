import { Effect } from "effect";

// The window of a story lays nothing out, so its observer never tells. Without one, Effect UI takes everything as on the screen.
export const everythingIsNear = Effect.acquireRelease(
	Effect.sync(() => {
		const { IntersectionObserver } = window;
		Object.assign(window, { IntersectionObserver: undefined });
		return IntersectionObserver;
	}),
	(IntersectionObserver) => Effect.sync(() => Object.assign(window, { IntersectionObserver })),
);
