import { distanceBetween, pointBetween } from "#client/pathMath.ts";

type Point = readonly [number, number];

export interface Step {
	readonly index: number;
	readonly x: number;
	readonly y: number;
}

// The places, `spacing` apart, where a tool such as the spray can stamps its picture along a path. `from` and `to` are lengths along the path.
// Steps are counted from the start of the path, so those of a line that grows stay where they are and keep their index.
export function stepsAlong(points: readonly Point[], spacing: number, { from, to }: { readonly from: number; readonly to: number }): readonly Step[] {
	const steps: Step[] = [];
	let index = Math.ceil(from / spacing);
	let segmentStart = 0;
	for (const [pointIndex, point] of points.entries()) {
		const previous = points[pointIndex - 1] ?? point;
		const segmentLength = distanceBetween(previous, point);
		const segmentEnd = segmentStart + segmentLength;
		for (; index * spacing <= Math.min(to, segmentEnd); index += 1) {
			const fraction = segmentLength === 0 ? 0 : (index * spacing - segmentStart) / segmentLength;
			const [x, y] = pointBetween(previous, point, fraction);
			steps.push({ index, x, y });
		}
		segmentStart = segmentEnd;
	}
	return steps;
}
