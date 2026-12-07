import { Effect } from "effect";
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { PrerenderFailure } from "#client/PrerenderFailure.ts";

function described(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

// React's prerender waits for every suspended boundary, so a page that suspends on its router's load is written loaded; a render error fails the page instead of writing its fallback.
export function staticMarkup(path: string, element: ReactNode): Effect.Effect<string, PrerenderFailure> {
	return Effect.tryPromise({
		catch: (cause) => new PrerenderFailure({ message: `the marketing page ${path} failed to render: ${described(cause)}` }),
		try: async (signal) => {
			const errors: unknown[] = [];
			const { prelude } = await prerender(element, { onError: (error) => void errors.push(error), signal });
			const html = await new Response(prelude).text();
			if (errors.length > 0) {
				throw new Error(errors.map(described).join("; "));
			}
			return html;
		},
	});
}
