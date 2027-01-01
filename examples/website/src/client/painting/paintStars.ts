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

function fillStar(context: CanvasRenderingContext2D, pointCount: number, outerRadius: number, innerRadius: number, rotation: number) {
	context.beginPath();
	for (let corner = 0; corner < pointCount * 2; corner += 1) {
		const angle = rotation + (corner * Math.PI) / pointCount;
		const radius = corner % 2 === 0 ? outerRadius : innerRadius;
		context.lineTo(Math.sin(angle) * radius, -Math.cos(angle) * radius);
	}
	context.fill();
}

// The pictures of SPRITES, side by side.
function paintedSprites(colour: string, spriteSize: number) {
	return cachedCanvas(`stars ${colour} ${spriteSize}`, spriteSize * SPRITE_COUNT, spriteSize, (context) => {
		const radius = spriteSize / 2 - 1;
		context.fillStyle = colour;
		context.translate(spriteSize / 2, spriteSize / 2);
		fillStar(context, 4, radius, radius * 0.24, 0);
		context.translate(spriteSize, 0);
		fillStar(context, 5, radius, radius * 0.46, 0.2);
		context.translate(spriteSize, 0);
		context.beginPath();
		context.arc(0, 0, radius / 2, 0, FULL_CIRCLE);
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
