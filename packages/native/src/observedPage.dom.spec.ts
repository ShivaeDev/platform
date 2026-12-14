import { expect } from "vitest";
import { observedPage, shownOn } from "#test/observedPage.ts";

for (const system of ["Android", "iOS"] as const) {
	observedPage.it(
		`a page on a fake ${system} phone hears of its own elements from the browser, which has its observer back when the phone is gone`,
		[shownOn(system)],
		function* ({ boxGrows, heard, observer, observesBox, phoneEnds, stopsObserving }) {
			yield* observesBox();
			yield* boxGrows();
			expect(yield* heard()).toStrictEqual(["the box"]);

			yield* stopsObserving();
			yield* boxGrows();
			expect(yield* heard()).toStrictEqual(["the box"]);

			yield* phoneEnds();
			expect(yield* observer()).toBe("the browser's");
		},
	);
}
