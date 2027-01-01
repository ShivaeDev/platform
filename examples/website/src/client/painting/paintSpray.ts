import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { cachedCanvas, roundUpToSpriteSize } from "#client/painting/canvases.ts";
import type { Mark } from "#client/painting/marks.ts";
import type { VisibleRange } from "#client/painting/paintMark.ts";
import { randomFraction, randomSequence, seedFromFirstPoint } from "#client/painting/random.ts";
import { type Step, stepsAlong } from "#client/painting/stepsAlong.ts";

const FULL_CIRCLE = Math.PI * 2;
const QUARTER_TURN = Math.PI / 2;
const FULL_STRENGTH = 3;

const CLOUD_COUNT = 6;
const CLOUD_SEED = 77;
const CLOUD_MARGIN_PX = 3;
const RANDOMS_PER_CLOUD = 1000;
const RANDOMS_PER_DOT = 4;

// Each decision about a drip reads its random numbers from a range of its own, far from those that place the clouds.
const DRIP_RANDOMS = { length: 6e5, offset: 7e5, presence: 5e5 };

interface CloudStyle {
	readonly hexColour: string;
	readonly scale: number;
	readonly strength: number;
}

function paintHaze(context: CanvasRenderingContext2D, cloudIndex: number, cloudSize: number, hexColour: string) {
	const [x, y] = [(cloudIndex + 0.5) * cloudSize, cloudSize / 2];
	const haze = context.createRadialGradient(x, y, 0, x, y, y * 0.85);
	haze.addColorStop(0, `${hexColour}52`);
	haze.addColorStop(0.5, `${hexColour}26`);
	haze.addColorStop(1, `${hexColour}00`);
	context.globalAlpha = 1;
	context.fillStyle = haze;
	context.fillRect(cloudIndex * cloudSize, 0, cloudSize, cloudSize);
}

function paintDots(context: CanvasRenderingContext2D, cloudIndex: number, cloudSize: number, { hexColour, scale, strength }: CloudStyle) {
	const [x, y] = [(cloudIndex + 0.5) * cloudSize, cloudSize / 2];
	const cloudRadius = cloudSize / 2 - CLOUD_MARGIN_PX;
	const dotCount = 110 + 52 * strength;
	context.fillStyle = hexColour;
	for (let dot = 0; dot < dotCount; dot += 1) {
		const random = randomSequence(CLOUD_SEED, cloudIndex * RANDOMS_PER_CLOUD + dot * RANDOMS_PER_DOT);
		const distanceFraction = random(0) ** 0.72 * 0.94;
		const distance = distanceFraction * cloudRadius;
		const angle = random(1) * FULL_CIRCLE;
		const dotRadius = scale * (0.7 + 1.5 * random(2) ** 4) * (1 + 0.25 * strength);
		context.globalAlpha = 0.35 + 0.6 * random(3) * (1 - distanceFraction * 0.5);
		context.beginPath();
		context.arc(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, dotRadius, 0, FULL_CIRCLE);
		context.fill();
	}
}

function paintedClouds(cloudSize: number, style: CloudStyle) {
	const { hexColour, strength } = style;
	return cachedCanvas(`spray ${hexColour} ${strength} ${cloudSize}`, cloudSize * CLOUD_COUNT, cloudSize, (context) => {
		for (let cloudIndex = 0; cloudIndex < CLOUD_COUNT; cloudIndex += 1) {
			paintHaze(context, cloudIndex, cloudSize, hexColour);
			paintDots(context, cloudIndex, cloudSize, style);
		}
	});
}

function paintDrip(context: CanvasRenderingContext2D, x: number, y: number, length: number) {
	context.beginPath();
	context.moveTo(x - 2.4, y);
	context.lineTo(x - 2, y + length);
	context.arc(x, y + length + 2, 5, Math.PI * 1.15, -Math.PI * 0.15, true);
	context.lineTo(x + 2.4, y);
	context.fill();
}

function paintDrips(context: CanvasRenderingContext2D, steps: readonly Step[], seed: number, lineWidth: number) {
	for (const { index, x, y } of steps) {
		if (!(index % 3 === 2 && randomFraction(seed, index + DRIP_RANDOMS.presence) < 0.7)) {
			continue;
		}
		const offset = (randomFraction(seed, index + DRIP_RANDOMS.offset) - 0.5) * lineWidth * 0.4;
		const length = 70 + 110 * randomFraction(seed, index + DRIP_RANDOMS.length);
		paintDrip(context, x + offset, y, length);
	}
}

// A line from the spray can: a few ready-made clouds of dots, chosen and turned at random along the path. At full strength the paint drips.
export function paintSpray(context: CanvasRenderingContext2D, { colour, points, strength, width }: Mark, { alpha, from, scale, to }: VisibleRange) {
	const hexColour = CHALK_COLOURS[colour];
	const cloudSize = roundUpToSpriteSize(width * scale);
	const clouds = paintedClouds(cloudSize, { hexColour, scale, strength });
	const seed = seedFromFirstPoint(points);
	const sheetTransform = context.getTransform();
	const steps = stepsAlong(points, width * 0.44, { from, to });
	context.globalAlpha = alpha;
	for (const { index, x, y } of steps) {
		const quarterTurns = Math.floor(randomFraction(seed, index * 2) * 4);
		const cloudIndex = Math.floor(randomFraction(seed, index * 2 + 1) * CLOUD_COUNT);
		context.translate(x, y);
		context.rotate(quarterTurns * QUARTER_TURN);
		context.drawImage(clouds, cloudIndex * cloudSize, 0, cloudSize, cloudSize, -width / 2, -width / 2, width, width);
		context.setTransform(sheetTransform);
	}
	if (strength === FULL_STRENGTH) {
		context.globalAlpha = alpha * 0.85;
		context.fillStyle = hexColour;
		paintDrips(context, steps, seed, width);
	}
}
