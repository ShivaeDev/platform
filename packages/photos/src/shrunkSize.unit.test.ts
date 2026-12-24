import { expect, it } from "vitest";
import { LONGEST_EDGE, shrunkSize } from "#shrunkSize.ts";

// How Claude counts an image: patches of 28 by 28 px, at most 4,784 of them.
function patches({ height, width }: { readonly height: number; readonly width: number }) {
	return Math.ceil(width / 28) * Math.ceil(height / 28);
}

it("keeps a small photo as it is and brings a large one, of any shape, to what Claude reads whole", () => {
	const large = [shrunkSize(4032, 3024), shrunkSize(3024, 4032), shrunkSize(3840, 2160), shrunkSize(1170, 8000)];

	expect(shrunkSize(1000, 800)).toStrictEqual({ height: 800, width: 1000 });
	expect(shrunkSize(4032, 3024)).toStrictEqual({ height: 1643, width: 2191 });
	expect(large.filter((size) => patches(size) > 4784 || Math.max(size.width, size.height) > LONGEST_EDGE)).toStrictEqual([]);
});
