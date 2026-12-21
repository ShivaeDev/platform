import { expect } from "vitest";
import { exportConditions, viteConfig } from "#test/viteConfig.ts";

for (const { conditions, resolved } of [
	{ conditions: [], resolved: ["module", "browser", "development|production"] },
	{ conditions: ["@shivaedev/source"], resolved: ["@shivaedev/source", "module", "browser", "development|production"] },
]) {
	viteConfig.it(
		`an app that names ${JSON.stringify(conditions)} resolves browser imports with exactly ${JSON.stringify(resolved)}, keeping Vite's own client conditions`,
		[exportConditions(conditions)],
		function* ({ browserConditions, build }) {
			yield* build();

			expect(yield* browserConditions()).toStrictEqual(resolved);
		},
	);
}
