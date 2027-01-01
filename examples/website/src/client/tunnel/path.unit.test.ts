import { expect, it } from "vitest";
import { measurePath, tunnelPath } from "#client/tunnel/path.ts";

const PHONE_WIDTH_PX = 376;
const COMPUTER_WIDTH_PX = 1240;

it.each([PHONE_WIDTH_PX, COMPUTER_WIDTH_PX])(
	"leads from the shaft to the right side, where the janitor stands, on a page %i pixels wide",
	(width) => {
		const points = tunnelPath(width);
		const { length, pointAt } = measurePath(points);
		const [endX] = pointAt(length);
		expect(pointAt(0)).toStrictEqual(points[0]);
		expect(endX).toBeGreaterThan(width * 0.6);
	},
);
