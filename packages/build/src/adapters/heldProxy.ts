import { Effect } from "effect";
import type { UserConfig } from "vite";

// A browser that connects again while the app starts would meet nobody, and wait longer each time before it asks again.
export function heldProxy(pages: Effect.Effect<void>) {
	return ({ server }: UserConfig): UserConfig => ({
		server: {
			proxy: Object.fromEntries(
				Object.entries(server?.proxy ?? {}).flatMap(([path, options]) =>
					typeof options === "string" ? [] : [[path, { bypass: () => Effect.runPromise(pages) }]],
				),
			),
		},
	});
}
