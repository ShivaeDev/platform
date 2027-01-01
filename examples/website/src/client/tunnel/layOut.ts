import { PIECE_DURATION_MS } from "#client/lineAnimation.ts";
import { paintEmptyTunnel } from "#client/tunnel/paintCrawler.ts";
import { measurePath, tunnelHeight, tunnelPath } from "#client/tunnel/path.ts";
import { tunnelProgress } from "#client/tunnel/progress.ts";

// Chalk falls into the tunnel from where it was drawn, so the canvas begins this far above the tunnel. tunnel.css moves it up by the same height.
const FALL_HEIGHT_PX = 240;
const MAX_PIXEL_RATIO = 2;
const MIN_CRAWLER_RADIUS_PX = 4.5;
const MAX_CRAWLER_RADIUS_PX = 9.5;
const RADIUS_PER_CRAWLER_DISTANCE = 0.56;
const TUNNEL_WIDTH_IN_CRAWLER_RADII = 4.2;

// A crawler is a circle with legs that stands for half a second of a drawn line, on its way through the tunnel. A radius of just over half the
// distance between two of them makes the crawlers of a new line overlap a little, so they look like one caterpillar.
function crawlerRadiusFor(tunnelLength: number) {
	const distanceBetweenCrawlers = tunnelLength * tunnelProgress(PIECE_DURATION_MS / 1000);
	return Math.min(MAX_CRAWLER_RADIUS_PX, Math.max(MIN_CRAWLER_RADIUS_PX, distanceBetweenCrawlers * RADIUS_PER_CRAWLER_DISTANCE));
}

export function layOutTunnel(canvas: HTMLCanvasElement) {
	const width = canvas.parentElement?.clientWidth ?? 0;
	const height = tunnelHeight(width) + FALL_HEIGHT_PX;
	const pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio);
	canvas.width = width * pixelRatio;
	canvas.height = height * pixelRatio;
	canvas.style.height = `${height}px`;

	const points = tunnelPath(width).map(([x, y]) => [x, y + FALL_HEIGHT_PX] as const);
	const path = measurePath(points);
	const crawlerRadius = crawlerRadiusFor(path.length);

	const emptyTunnel = document.createElement("canvas");
	emptyTunnel.width = canvas.width;
	emptyTunnel.height = canvas.height;
	const context = emptyTunnel.getContext("2d");
	if (context !== null) {
		context.scale(pixelRatio, pixelRatio);
		context.lineCap = "round";
		context.lineJoin = "round";
		paintEmptyTunnel(context, points, crawlerRadius * TUNNEL_WIDTH_IN_CRAWLER_RADII);
	}
	return { crawlerRadius, emptyTunnel, height, path, pixelRatio, width };
}
