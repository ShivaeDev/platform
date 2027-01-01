import { INK } from "#client/ink.ts";
import type { Crawler } from "#client/tunnel/crawlersOf.ts";
import { BURROW } from "#client/tunnel/path.ts";

type Brush = CanvasRenderingContext2D;
type Point = readonly [number, number];

const AROUND = Math.PI * 2;
const RIM = "#80603f";
const DARK = "#221914";
const SEEN_LEGS = 4;

export function digs(on: Brush, points: readonly Point[], wide: number) {
	const [endX, endY] = points.at(-1) ?? [0, 0];
	const way = new Path2D();
	for (const point of points) {
		way.lineTo(...point);
	}
	for (const [ink, more] of [
		[RIM, 3],
		[DARK, 0],
	] as const) {
		on.strokeStyle = ink;
		on.fillStyle = ink;
		on.lineWidth = wide + 2 * more;
		on.stroke(way);
		on.beginPath();
		on.ellipse(endX + BURROW / 2, endY - 4, BURROW / 2 + 12 + more, 30 + more, 0, 0, AROUND);
		on.fill();
	}
	on.fillRect(endX - 12, endY - wide / 2, 26, wide);
}

interface Looks {
	readonly ahead: Point;
	readonly at: Point;
	readonly far: number;
	readonly isHead: boolean;
	readonly isYou: boolean;
	readonly seconds: number;
}

function head(on: Brush, { ahead, at: [x, y], far }: Looks, says: string | undefined) {
	const looks = Math.sign(ahead[0] - x) || 1;
	for (const [ink, aside, size] of [
		["#fffdf2", 0.3, 0.44],
		["#1b2225", 0.44, 0.22],
	] as const) {
		on.fillStyle = ink;
		on.beginPath();
		on.arc(x + looks * far * aside, y - far * 0.25, far * size, 0, AROUND);
		on.fill();
	}
	if (says !== undefined) {
		on.font = "19px Chalk, cursive";
		on.textAlign = "center";
		on.fillStyle = "#f7dc6f";
		on.fillText(says, x, y - far - 7);
	}
}

function legs(on: Brush, { at: [x, y], far, seconds }: Looks, ink: string, born: number) {
	const step = Math.sin(seconds * 14 + born) * far * 0.35;
	on.strokeStyle = ink;
	on.lineWidth = Math.max(1, far * 0.28);
	on.beginPath();
	on.moveTo(x - far * 0.3, y + far * 0.6);
	on.lineTo(x - far * 0.3 + step, y + far * 1.5);
	on.moveTo(x + far * 0.35, y + far * 0.6);
	on.lineTo(x + far * 0.35 - step, y + far * 1.5);
	on.stroke();
}

// A round piece on two legs. The first one of a line has its eye.
export function crawls(on: Brush, { born, colour }: Crawler, looks: Looks) {
	const { at, far, isHead, isYou } = looks;
	const [x, y] = at;
	if (far > SEEN_LEGS) {
		legs(on, looks, INK[colour], born);
	}
	on.fillStyle = INK[colour];
	on.beginPath();
	on.arc(x, y, far, 0, AROUND);
	on.fill();
	on.strokeStyle = "#0005";
	on.lineWidth = 1;
	on.stroke();
	if (isHead) {
		head(on, looks, isYou ? "you" : undefined);
	}
}

// What is left of a piece that the janitor took. `share` is how much of that moment is over.
export function puffs(on: Brush, colour: Crawler["colour"], [x, y]: Point, share: number) {
	on.globalAlpha = 1 - share;
	on.fillStyle = INK[colour];
	for (let index = 0; index < 6; index += 1) {
		const turn = (index * AROUND) / 6;
		on.beginPath();
		on.arc(x + Math.cos(turn) * 22 * share, y - 8 * share + Math.sin(turn) * 16 * share, 2.4 * (1 - share) + 0.6, 0, AROUND);
		on.fill();
	}
	on.globalAlpha = 1;
}
