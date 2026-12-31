type Point = readonly [number, number];

export interface Step {
	readonly index: number;
	readonly x: number;
	readonly y: number;
}

// Every place where a tool sets something down on its way. A line that gets longer keeps the places it had.
export function stepsOn(points: readonly Point[], apart: number, { from, to }: { readonly from: number; readonly to: number }): readonly Step[] {
	const steps: Step[] = [];
	let index = Math.ceil(from / apart);
	let way = 0;
	for (const [at, [x, y]] of points.entries()) {
		const [lastX, lastY] = points[at - 1] ?? [x, y];
		const long = Math.hypot(x - lastX, y - lastY);
		for (; index * apart <= Math.min(to, way + long); index += 1) {
			const share = long === 0 ? 0 : (index * apart - way) / long;
			steps.push({ index, x: lastX + (x - lastX) * share, y: lastY + (y - lastY) * share });
		}
		way += long;
	}
	return steps;
}
