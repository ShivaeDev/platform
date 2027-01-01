import { roundUpToSpriteSize, scratchContext } from "#client/painting/canvases.ts";
import type { Mark } from "#client/painting/marks.ts";
import { DROP_PICTURE_SIZE_IN_RADII, paintedWaterDrop } from "#client/painting/paintedWaterDrop.ts";
import type { VisibleRange } from "#client/painting/paintMark.ts";
import { randomSequence, seedFromFirstPoint } from "#client/painting/random.ts";
import { type Step, stepsAlong } from "#client/painting/stepsAlong.ts";

const FULL_CIRCLE = Math.PI * 2;
const RANDOMS_PER_DROP = 3;
const LARGE_DROP_LENSES = [
	{ radiusFraction: 1, zoom: 1.2 },
	{ radiusFraction: 0.8, zoom: 1.7 },
];
const SMALL_DROP_LENSES = [{ radiusFraction: 1, zoom: 1.5 }];

interface Drop {
	readonly radius: number;
	readonly x: number;
	readonly y: number;
}

// The path starts with one drop of full width. Smaller ones, every third of them larger than the rest, lie scattered along it.
function dropAtStep({ index, x, y }: Step, seed: number, width: number): Drop {
	if (index === 0) {
		return { radius: width / 2, x, y };
	}
	const random = randomSequence(seed, index * RANDOMS_PER_DROP);
	const sizeFraction = index % 3 === 0 ? 0.5 + 0.35 * random(0) : 0.16 + 0.24 * random(0);
	const distance = (random(1) - 0.5) * width * 0.8;
	const angle = random(2) * FULL_CIRCLE;
	return { radius: (width / 2) * sizeFraction, x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
}

function copyChalk(context: CanvasRenderingContext2D, box: Mark["box"]) {
	const { a: scaleX, d: scaleY, e: originX, f: originY } = context.getTransform();
	const left = Math.floor(scaleX * box.left + originX);
	const top = Math.floor(scaleY * box.top + originY);
	const width = Math.ceil(scaleX * box.width) + 1;
	const height = Math.ceil(scaleY * box.height) + 1;
	const copy = scratchContext("chalk under drops", width, height);
	copy?.drawImage(context.canvas, left, top, width, height, 0, 0, width, height);
	return copy && { canvas: copy.canvas, originX: originX - left, originY: originY - top, scaleX, scaleY };
}

function magnifyChalk(
	context: CanvasRenderingContext2D,
	{ radius, x, y }: Drop,
	lineWidth: number,
	chalk: NonNullable<ReturnType<typeof copyChalk>>,
) {
	const lenses = radius > lineWidth * 0.22 ? LARGE_DROP_LENSES : SMALL_DROP_LENSES;
	context.save();
	for (const { radiusFraction, zoom } of lenses) {
		const lensRadius = radius * radiusFraction;
		const sourceRadius = lensRadius / zoom;
		context.beginPath();
		context.arc(x, y, lensRadius, 0, FULL_CIRCLE);
		context.clip();
		context.clearRect(x - radius - 1, y - radius - 1, 2 * radius + 2, 2 * radius + 2);
		context.drawImage(
			chalk.canvas,
			chalk.scaleX * (x - sourceRadius) + chalk.originX,
			chalk.scaleY * (y - sourceRadius) + chalk.originY,
			2 * sourceRadius * chalk.scaleX,
			2 * sourceRadius * chalk.scaleY,
			x - lensRadius,
			y - lensRadius,
			2 * lensRadius,
			2 * lensRadius,
		);
	}
	context.restore();
}

// Water drops that lie on the chalkboard and magnify the chalk under them like a lens, a large drop most of all in its middle.
export function paintDrops(context: CanvasRenderingContext2D, { box, points, width }: Mark, { scale, to }: VisibleRange) {
	const chalk = copyChalk(context, box);
	if (chalk === null) {
		return;
	}
	const largestPictureSize = (width / 2) * DROP_PICTURE_SIZE_IN_RADII;
	const picture = paintedWaterDrop(roundUpToSpriteSize(largestPictureSize * scale));
	const seed = seedFromFirstPoint(points);
	for (const step of stepsAlong(points, width * 0.75, { from: 0, to })) {
		const drop = dropAtStep(step, seed, width);
		magnifyChalk(context, drop, width, chalk);
		const pictureSize = drop.radius * DROP_PICTURE_SIZE_IN_RADII;
		context.drawImage(picture, drop.x - pictureSize / 2, drop.y - pictureSize / 2, pictureSize, pictureSize);
	}
}
