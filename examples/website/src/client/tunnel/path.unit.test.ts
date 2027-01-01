import { expect, it } from "vitest";
import { path, walker } from "#client/tunnel/path.ts";

it("ends at the right on a phone and on a computer, where the janitor stands", () => {
	for (const width of [376, 1240]) {
		const points = path(width);
		const { at, length } = walker(points);
		const [x] = at(length);
		expect(x).toBeGreaterThan(width * 0.6);
		expect(at(0)).toStrictEqual(points[0]);
	}
});
