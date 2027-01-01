import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { cachedCanvas, roundUpToSpriteSize } from "#client/painting/canvases.ts";
import type { Mark } from "#client/painting/marks.ts";
import type { VisibleRange } from "#client/painting/paintMark.ts";
import { randomSequence, seedFromFirstPoint } from "#client/painting/random.ts";
import { stepsAlong } from "#client/painting/stepsAlong.ts";

const FULL_CIRCLE = Math.PI * 2;
const STEP_LENGTH = 7.5;
const STEPS_PER_STAR = 5;
const RANDOMS_PER_STEP = 6;
const SPRITES = { fivePointedStar: 1, fourPointedStar: 0, speck: 2 };
const SPRITE_COUNT = 3;

interface StarShape {
	readonly innerRadiusFraction: number;
	readonly pointCount: number;
	readonly rotation: number;
}

function fillStar(
	context: CanvasRenderingContext2D,
	centre: { readonly x: number; readonly y: number },
	outerRadius: number,
	{ innerRadiusFraction, pointCount, rotation }: StarShape,
) {
	context.beginPath();
	for (let corner = 0; corner < pointCount * 2; corner += 1) {
		const angle = rotation + (corner * Math.PI) / pointCount;
		const radius = corner % 2 === 0 ? outerRadius : outerRadius * innerRadiusFraction;
		context.lineTo(centre.x + Math.sin(angle) * radius, centre.y - Math.cos(angle) * radius);
	}
	context.closePath();
	context.fill();
}

function paintedSprites(colour: string, spriteSize: number) {
	return cachedCanvas(`stars ${colour} ${spriteSize}`, spriteSize * SPRITE_COUNT, spriteSize, (context) => {
		const radius = spriteSize / 2 - 1;
		function centreOf(sprite: number) {
			return { x: (sprite + 0.5) * spriteSize, y: spriteSize / 2 };
		}
		context.fillStyle = colour;
		fillStar(context, centreOf(SPRITES.fourPointedStar), radius, { innerRadiusFraction: 0.24, pointCount: 4, rotation: 0 });
		fillStar(context, centreOf(SPRITES.fivePointedStar), radius, { innerRadiusFraction: 0.46, pointCount: 5, rotation: 0.2 });
		const speck = centreOf(SPRITES.speck);
		context.beginPath();
		context.arc(speck.x, speck.y, radius / 2, 0, FULL_CIRCLE);
		context.fill();
	});
}

// A line of the stars tool: a trail of stars scattered around the path, with fainter specks between them.
export function paintStars(context: CanvasRenderingContext2D, { colour, points, strength, width }: Mark, { alpha, from, scale, to }: VisibleRange) {
	const starSize = 12 + 9 * strength;
	const spriteSize = roundUpToSpriteSize(starSize * 2 * scale);
	const sprites = paintedSprites(CHALK_COLOURS[colour], spriteSize);
	const seed = seedFromFirstPoint(points);
	for (const { index, x, y } of stepsAlong(points, STEP_LENGTH, { from, to })) {
		const random = randomSequence(seed, index * RANDOMS_PER_STEP);
		const isStar = index % STEPS_PER_STAR === 0;
		const starSprite = random(0) < 0.62 ? SPRITES.fourPointedStar : SPRITES.fivePointedStar;
		const sprite = isStar ? starSprite : SPRITES.speck;
		const size = isStar ? starSize * (0.9 + 1.1 * random(1)) : 3.5 + (6 + 4 * strength) * random(1) ** 2;
		const distance = (random(2) + random(3) - 1) * width * (isStar ? 0.55 : 1.1);
		const angle = random(4) * FULL_CIRCLE;
		const left = x + Math.cos(angle) * distance - size / 2;
		const top = y + Math.sin(angle) * distance - size / 2;
		context.globalAlpha = isStar ? alpha : alpha * (0.45 + 0.5 * random(5));
		context.drawImage(sprites, sprite * spriteSize, 0, spriteSize, spriteSize, left, top, size, size);
	}
}
