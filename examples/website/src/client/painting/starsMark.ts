import { INK } from "#client/ink.ts";
import { cellOf, stamp } from "#client/painting/canvases.ts";
import { rolls, seedOf } from "#client/painting/chance.ts";
import type { Mark } from "#client/painting/marks.ts";
import { stepsOn } from "#client/painting/stepsOn.ts";
import type { Way } from "#client/painting/strokeMark.ts";

const AROUND = Math.PI * 2;

function star(brush: CanvasRenderingContext2D, middle: number, far: number, { inner, tips, turn }: { inner: number; tips: number; turn: number }) {
	brush.beginPath();
	for (let index = 0; index < tips * 2; index += 1) {
		const angle = turn + (index * Math.PI) / tips;
		const long = index % 2 === 0 ? far : far * inner;
		brush.lineTo(middle + Math.sin(angle) * long, far + 1 - Math.cos(angle) * long);
	}
	brush.closePath();
	brush.fill();
}

// What a fairy leaves behind: stars, and specks around them.
export function starsMark(on: CanvasRenderingContext2D, { colour, points, strength, width }: Mark, { alpha, from, scale, to }: Way) {
	const ink = INK[colour];
	const big = 12 + 9 * strength;
	const cell = cellOf(big * 2 * scale);
	const kinds = stamp(`stars ${ink} ${cell}`, cell * 3, cell, (brush) => {
		const far = cell / 2 - 1;
		brush.fillStyle = ink;
		star(brush, cell * 0.5, far, { inner: 0.24, tips: 4, turn: 0 });
		star(brush, cell * 1.5, far, { inner: 0.46, tips: 5, turn: 0.2 });
		brush.beginPath();
		brush.arc(cell * 2.5, cell / 2, far / 2, 0, AROUND);
		brush.fill();
	});
	const seed = seedOf(points);
	for (const { index, x, y } of stepsOn(points, 7.5, { from, to })) {
		const roll = rolls(seed, index * 6);
		const leads = index % 5 === 0;
		const shape = roll(0) < 0.62 ? 0 : 1;
		const size = leads ? big * (0.9 + 1.1 * roll(1)) : 3.5 + (6 + 4 * strength) * roll(1) ** 2;
		const far = (roll(2) + roll(3) - 1) * width * (leads ? 0.55 : 1.1);
		const turn = roll(4) * AROUND;
		on.globalAlpha = leads ? alpha : alpha * (0.45 + 0.5 * roll(5));
		on.drawImage(
			kinds,
			(leads ? shape : 2) * cell,
			0,
			cell,
			cell,
			x + Math.cos(turn) * far - size / 2,
			y + Math.sin(turn) * far - size / 2,
			size,
			size,
		);
	}
}
