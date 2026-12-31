import { cellOf, scratch } from "#client/painting/canvases.ts";
import { rolls, seedOf } from "#client/painting/chance.ts";
import { glass } from "#client/painting/glass.ts";
import type { Mark } from "#client/painting/marks.ts";
import { type Step, stepsOn } from "#client/painting/stepsOn.ts";
import type { Way } from "#client/painting/strokeMark.ts";

const AROUND = Math.PI * 2;

// The first drop is whole and where the finger was. On its way it leaves smaller ones beside each other.
function dropAt({ index, x, y }: Step, seed: number, width: number) {
	if (index === 0) {
		return { far: width / 2, x, y };
	}
	const roll = rolls(seed, index * 3);
	const small = index % 3 === 0 ? 0.5 + 0.35 * roll(0) : 0.16 + 0.24 * roll(0);
	const off = (roll(1) - 0.5) * width * 0.8;
	const turn = roll(2) * AROUND;
	return { far: (width / 2) * small, x: x + Math.cos(turn) * off, y: y + Math.sin(turn) * off };
}

// Drops of water stay on the board and show the chalk under them larger, most of all in their middle.
export function dropMark(on: CanvasRenderingContext2D, { box, points, width }: Mark, { scale, to }: Way) {
	const { a, d, e, f } = on.getTransform();
	const [left, top] = [Math.floor(a * box.left + e), Math.floor(d * box.top + f)];
	const [wide, high] = [Math.ceil(a * box.width) + 1, Math.ceil(d * box.height) + 1];
	const under = scratch("under", wide, high);
	under?.drawImage(on.canvas, left, top, wide, high, 0, 0, wide, high);
	const shine = glass(cellOf(width * 1.5 * scale));
	const seed = seedOf(points);
	for (const step of under ? stepsOn(points, width * 0.75, { from: 0, to }) : []) {
		const { far, x, y } = dropAt(step, seed, width);
		const rings =
			far > width * 0.22
				? ([
						[1, 1.2],
						[0.8, 1.7],
					] as const)
				: ([[1, 1.5]] as const);
		on.save();
		for (const [rim, zoom] of rings) {
			const [out, seen] = [far * rim, (far * rim) / zoom];
			on.beginPath();
			on.arc(x, y, out, 0, AROUND);
			on.clip();
			on.clearRect(x - far - 1, y - far - 1, 2 * far + 2, 2 * far + 2);
			if (under) {
				on.drawImage(
					under.canvas,
					a * (x - seen) + e - left,
					d * (y - seen) + f - top,
					2 * seen * a,
					2 * seen * d,
					x - out,
					y - out,
					2 * out,
					2 * out,
				);
			}
		}
		on.restore();
		on.drawImage(shine, x - far * 1.5, y - far * 1.5, far * 3, far * 3);
	}
}
