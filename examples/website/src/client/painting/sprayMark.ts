import { INK } from "#client/ink.ts";
import { cellOf, stamp } from "#client/painting/canvases.ts";
import { chance, rolls, seedOf } from "#client/painting/chance.ts";
import type { Mark } from "#client/painting/marks.ts";
import { type Step, stepsOn } from "#client/painting/stepsOn.ts";
import type { Way } from "#client/painting/strokeMark.ts";

const CLOUDS = 6;
const AROUND = Math.PI * 2;

function cloud(
	brush: CanvasRenderingContext2D,
	cell: number,
	which: number,
	{ ink, scale, strength }: { ink: string; scale: number; strength: number },
) {
	const [x, y] = [(which + 0.5) * cell, cell / 2];
	const haze = brush.createRadialGradient(x, y, 0, x, y, y * 0.85);
	haze.addColorStop(0, `${ink}52`);
	haze.addColorStop(0.5, `${ink}26`);
	haze.addColorStop(1, `${ink}00`);
	brush.globalAlpha = 1;
	brush.fillStyle = haze;
	brush.fillRect(which * cell, 0, cell, cell);
	brush.fillStyle = ink;
	for (let drop = 0; drop < 110 + 52 * strength; drop += 1) {
		const roll = rolls(77, which * 1000 + drop * 4);
		const far = roll(0) ** 0.72 * 0.94;
		const turn = roll(1) * AROUND;
		brush.globalAlpha = 0.35 + 0.6 * roll(3) * (1 - far * 0.5);
		brush.beginPath();
		brush.arc(
			x + Math.cos(turn) * far * (y - 3),
			y + Math.sin(turn) * far * (y - 3),
			scale * (0.7 + 1.5 * roll(2) ** 4) * (1 + 0.25 * strength),
			0,
			AROUND,
		);
		brush.fill();
	}
}

function drip(on: CanvasRenderingContext2D, { x, y }: Step, long: number) {
	on.beginPath();
	on.moveTo(x - 2.4, y);
	on.lineTo(x - 2, y + long);
	on.arc(x, y + long + 2, 5, Math.PI * 1.15, -Math.PI * 0.15, true);
	on.lineTo(x + 2.4, y);
	on.fill();
}

// A few clouds of drops lie along the way, each turned by chance. A full can runs.
export function sprayMark(on: CanvasRenderingContext2D, { colour, points, strength, width }: Mark, { alpha, from, scale, to }: Way) {
	const ink = INK[colour];
	const cell = cellOf(width * scale);
	const clouds = stamp(`spray ${ink} ${strength} ${cell}`, cell * CLOUDS, cell, (brush) => {
		for (let which = 0; which < CLOUDS; which += 1) {
			cloud(brush, cell, which, { ink, scale, strength });
		}
	});
	const seed = seedOf(points);
	const upright = on.getTransform();
	const steps = stepsOn(points, width * 0.44, { from, to });
	on.globalAlpha = alpha;
	for (const { index, x, y } of steps) {
		on.translate(x, y);
		on.rotate((Math.floor(chance(seed, index * 2) * 4) * Math.PI) / 2);
		on.drawImage(clouds, Math.floor(chance(seed, index * 2 + 1) * CLOUDS) * cell, 0, cell, cell, -width / 2, -width / 2, width, width);
		on.setTransform(upright);
	}
	on.globalAlpha = alpha * 0.85;
	on.fillStyle = ink;
	for (const { index, x, y } of strength === 3 ? steps : []) {
		if (index % 3 === 2 && chance(seed, index + 5e5) < 0.7) {
			drip(on, { index, x: x + (chance(seed, index + 7e5) - 0.5) * width * 0.4, y }, 70 + 110 * chance(seed, index + 6e5));
		}
	}
}
