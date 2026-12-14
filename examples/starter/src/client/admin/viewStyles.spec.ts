import { expect } from "vitest";
import { stylesheets } from "#test-support/stylesheets.ts";

for (const mode of ["development", "production"] as const) {
	stylesheets.it(
		`the ${mode} stylesheet lays the built-in admin tables out in rows from small screens up`,
		[],
		function* ({ compile, displayFromSmallScreens }) {
			yield* compile(mode);

			expect(displayFromSmallScreens("table-row")).toBe("table-row");
		},
	);
}
