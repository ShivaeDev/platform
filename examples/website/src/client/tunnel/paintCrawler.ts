import { CHALK_COLOURS } from "#client/chalkColours.ts";
import type { Crawler } from "#client/tunnel/crawlersFromNotes.ts";
import { JANITOR_ROOM_WIDTH_PX } from "#client/tunnel/path.ts";

type Point = readonly [number, number];

const FULL_CIRCLE = Math.PI * 2;
const MIN_RADIUS_WITH_LEGS_PX = 4;
const DUST_GRAINS = 6;

function fillCircle(context: CanvasRenderingContext2D, colour: string, [x, y]: Point, radius: number) {
	context.fillStyle = colour;
	context.beginPath();
	context.arc(x, y, radius, 0, FULL_CIRCLE);
	context.fill();
}

function openDoorwayToRoom(context: CanvasRenderingContext2D, [x, y]: Point, tunnelWidth: number, colour: string) {
	context.fillStyle = colour;
	context.fillRect(x - 12, y - tunnelWidth / 2, 26, tunnelWidth);
}

// The tunnel and, at its end, the round room where the janitor waits.
export function paintEmptyTunnel(context: CanvasRenderingContext2D, points: readonly Point[], tunnelWidth: number) {
	const [endX, endY] = points.at(-1) ?? [0, 0];
	const path = new Path2D();
	for (const point of points) {
		path.lineTo(...point);
	}
	const earthRim = { colour: "#80603f", marginPx: 3 };
	const darkInside = { colour: "#221914", marginPx: 0 };
	for (const { colour, marginPx } of [earthRim, darkInside]) {
		context.strokeStyle = colour;
		context.fillStyle = colour;
		context.lineWidth = tunnelWidth + 2 * marginPx;
		context.stroke(path);
		context.beginPath();
		context.ellipse(endX + JANITOR_ROOM_WIDTH_PX / 2, endY - 4, JANITOR_ROOM_WIDTH_PX / 2 + 12 + marginPx, 30 + marginPx, 0, 0, FULL_CIRCLE);
		context.fill();
	}
	openDoorwayToRoom(context, [endX, endY], tunnelWidth, darkInside.colour);
}

interface CrawlerPose {
	readonly hasEye: boolean;
	readonly hasYouLabel: boolean;
	readonly pointAhead: Point;
	readonly position: Point;
	readonly radius: number;
	readonly timeMs: number;
}

function paintEye(context: CanvasRenderingContext2D, { pointAhead, position: [x, y], radius }: CrawlerPose) {
	const facing = Math.sign(pointAhead[0] - x) || 1;
	const eyeY = y - radius * 0.25;
	fillCircle(context, "#fffdf2", [x + facing * radius * 0.3, eyeY], radius * 0.44);
	fillCircle(context, "#1b2225", [x + facing * radius * 0.44, eyeY], radius * 0.22);
}

function paintYouLabel(context: CanvasRenderingContext2D, { position: [x, y], radius }: CrawlerPose) {
	context.font = "19px Chalk, cursive";
	context.textAlign = "center";
	context.fillStyle = "#f7dc6f";
	context.fillText("you", x, y - radius - 7);
}

function paintLegs(context: CanvasRenderingContext2D, { drawnAtMs, colour }: Crawler, { position: [x, y], radius, timeMs }: CrawlerPose) {
	const offsetFromOtherCrawlers = drawnAtMs;
	const swing = Math.sin((timeMs / 1000) * 14 + offsetFromOtherCrawlers) * radius * 0.35;
	context.strokeStyle = CHALK_COLOURS[colour];
	context.lineWidth = Math.max(1, radius * 0.28);
	context.beginPath();
	context.moveTo(x - radius * 0.3, y + radius * 0.6);
	context.lineTo(x - radius * 0.3 + swing, y + radius * 1.5);
	context.moveTo(x + radius * 0.35, y + radius * 0.6);
	context.lineTo(x + radius * 0.35 - swing, y + radius * 1.5);
	context.stroke();
}

// A crawler is one piece of somebody's chalk, drawn as a round bug with two legs on its way to the janitor. Only some have an eye.
export function paintCrawler(context: CanvasRenderingContext2D, crawler: Crawler, pose: CrawlerPose) {
	const { hasEye, hasYouLabel, position, radius } = pose;
	if (radius > MIN_RADIUS_WITH_LEGS_PX) {
		paintLegs(context, crawler, pose);
	}
	fillCircle(context, CHALK_COLOURS[crawler.colour], position, radius);
	context.strokeStyle = "#0005";
	context.lineWidth = 1;
	context.stroke();
	if (hasEye) {
		paintEye(context, pose);
	}
	if (hasYouLabel) {
		paintYouLabel(context, pose);
	}
}

export function paintDustOfSweptCrawler(context: CanvasRenderingContext2D, colour: Crawler["colour"], [x, y]: Point, progress: number) {
	context.globalAlpha = 1 - progress;
	for (let grain = 0; grain < DUST_GRAINS; grain += 1) {
		const angle = (grain * FULL_CIRCLE) / DUST_GRAINS;
		const grainX = x + Math.cos(angle) * 22 * progress;
		const grainY = y - 8 * progress + Math.sin(angle) * 16 * progress;
		fillCircle(context, CHALK_COLOURS[colour], [grainX, grainY], 2.4 * (1 - progress) + 0.6);
	}
	context.globalAlpha = 1;
}
