import type { HtmlSubscription } from "effect/ui/html";
import { crawlerDistances } from "#client/tunnel/crawlerDistances.ts";
import type { Crawler } from "#client/tunnel/crawlersFromNotes.ts";
import { easeInOut, FAST_FORWARD_DUST_SECONDS, fastForwardSeconds, isFastForwarding } from "#client/tunnel/fastForward.ts";
import { layOutTunnel } from "#client/tunnel/layOut.ts";
import { paintCrawler, paintDust } from "#client/tunnel/paintCrawler.ts";
import { crawlerScale } from "#client/tunnel/progress.ts";
import { NOTE_LIFETIME_SECONDS } from "#modules/chalk/noteLifetime.ts";

type Point = readonly [number, number];

const FALL_MS = 800;
// Chalk that is older when this window first sees it, as on a page load, starts inside the tunnel.
const MAX_AGE_TO_FALL_SECONDS = 5;
const REMOVAL_DUST_MS = 600;
const LANE_SPACING_PX = 4;
const SHEET_WIDTH_UNITS = 1000;
const LOOK_AHEAD_PX = 6;
const CATCH_UP_PER_FRAME = 0.2;

interface TrackedCrawler {
	readonly appearedAtMs: number;
	readonly crawler: Crawler;
	distance: number | undefined;
	position: Point;
}

interface DustCloud {
	readonly colour: Crawler["colour"];
	readonly position: Point;
	readonly startedAtMs: number;
}

interface TunnelUpdate {
	readonly fastForwardPresses: number;
	readonly newestFirst: readonly Crawler[];
	readonly serverTimeMs: number;
}

// Paints the tunnel below the chalkboard. Each half-second piece of a drawn line is a crawler on its way to the janitor at the end, the background
// job that removes it after 15 minutes: the older, the further. A visitor can fast forward through those minutes. It paints only while the tunnel is
// on the screen. Times are those of the browser's frames, and `serverAheadMs` turns them into the server's, by which chalk ages.
export function createTunnelPainter(canvas: HTMLCanvasElement, frames: HtmlSubscription.AnimationFrames) {
	const context = canvas.getContext("2d");
	let trackedCrawlers: readonly TrackedCrawler[] = [];
	let dustClouds: readonly DustCloud[] = [];
	let serverAheadMs = 0;
	let fastForwardPresses = 0;
	let fastForwardStartedAtMs = Number.NEGATIVE_INFINITY;
	let layout = layOutTunnel(canvas);
	let stopFrames: (() => void) | undefined;

	function findPositionOnSheet({ sheet, x, y }: Crawler): Point | undefined {
		const sheetBox = canvas.closest(".chalkboard")?.querySelector(`[data-sheet="${sheet}"]`)?.getBoundingClientRect();
		const canvasBox = canvas.getBoundingClientRect();
		const scale = (sheetBox?.width ?? 0) / SHEET_WIDTH_UNITS;
		return sheetBox && [sheetBox.left - canvasBox.left + x * scale, sheetBox.top - canvasBox.top + y * scale];
	}

	function moveCrawler(tracked: TrackedCrawler, targetDistance: number, timeMs: number, ageSeconds: number) {
		const jumps = tracked.distance === undefined || isFastForwarding(timeMs - fastForwardStartedAtMs);
		const distance = tracked.distance ?? targetDistance;
		tracked.distance = jumps ? targetDistance : distance + (targetDistance - distance) * CATCH_UP_PER_FRAME;
		const [x, pathY] = layout.path.pointAt(tracked.distance);
		const y = pathY + tracked.crawler.lane * LANE_SPACING_PX;
		const fallProgress = (timeMs - tracked.appearedAtMs) / FALL_MS;
		const isFalling = fallProgress < 1 && ageSeconds < MAX_AGE_TO_FALL_SECONDS;
		const [fromX, fromY] = (isFalling ? findPositionOnSheet(tracked.crawler) : undefined) ?? [x, y];
		tracked.position = [fromX + (x - fromX) * easeInOut(fallProgress), fromY + (y - fromY) * Math.min(1, fallProgress) ** 2];
	}

	function paintCrawlers(target: CanvasRenderingContext2D, timeMs: number) {
		const fastForwardMs = timeMs - fastForwardStartedAtMs;
		const tunnelTimeMs = timeMs + serverAheadMs + 1000 * fastForwardSeconds(fastForwardMs);
		const crawlers = trackedCrawlers.map(({ crawler }) => crawler);
		const distances = crawlerDistances(crawlers, { timeMs: tunnelTimeMs, tunnelLength: layout.path.length });
		const firstKeyOfNote = new Map(crawlers.map(({ key, noteId }) => [noteId, key]));
		const newestOwnNoteId = crawlers.find(({ isOwn }) => isOwn)?.noteId;
		for (const [index, tracked] of trackedCrawlers.entries()) {
			const { crawler } = tracked;
			const ageSeconds = (tunnelTimeMs - crawler.drawnAtMs) / 1000;
			moveCrawler(tracked, distances[index] ?? 0, timeMs, ageSeconds);
			if (isFastForwarding(fastForwardMs) && ageSeconds > NOTE_LIFETIME_SECONDS) {
				paintDust(target, crawler.colour, tracked.position, Math.min(1, (ageSeconds - NOTE_LIFETIME_SECONDS) / FAST_FORWARD_DUST_SECONDS));
				continue;
			}
			const isFirstOfNote = firstKeyOfNote.get(crawler.noteId) === crawler.key;
			paintCrawler(target, crawler, {
				hasEye: isFirstOfNote,
				hasYouLabel: isFirstOfNote && crawler.noteId === newestOwnNoteId,
				pointAhead: layout.path.pointAt((tracked.distance ?? 0) + LOOK_AHEAD_PX),
				position: tracked.position,
				radius: layout.crawlerRadius * crawlerScale(ageSeconds),
				timeMs,
			});
		}
	}

	function paintFrame(timeMs: number) {
		if (context === null || layout.width === 0) {
			return;
		}
		context.setTransform(layout.pixelRatio, 0, 0, layout.pixelRatio, 0, 0);
		context.clearRect(0, 0, canvas.width, canvas.height);
		context.lineCap = "round";
		context.lineJoin = "round";
		context.drawImage(layout.emptyTunnel, 0, 0, layout.width, layout.height);
		paintCrawlers(context, timeMs);
		dustClouds = dustClouds.filter(({ startedAtMs }) => timeMs - startedAtMs <= REMOVAL_DUST_MS);
		for (const { colour, position, startedAtMs } of dustClouds) {
			paintDust(context, colour, position, (timeMs - startedAtMs) / REMOVAL_DUST_MS);
		}
	}

	const resizeObserver = new ResizeObserver(() => {
		if (canvas.parentElement?.clientWidth !== layout.width) {
			layout = layOutTunnel(canvas);
		}
	});
	if (canvas.parentElement !== null) {
		resizeObserver.observe(canvas.parentElement);
	}
	const screenObserver = new IntersectionObserver((entries) => {
		stopFrames?.();
		stopFrames = entries.at(-1)?.isIntersecting === true ? frames.listen(paintFrame) : undefined;
	});
	screenObserver.observe(canvas);

	return {
		stop() {
			resizeObserver.disconnect();
			screenObserver.disconnect();
			stopFrames?.();
		},
		update({ fastForwardPresses: presses, newestFirst, serverTimeMs }: TunnelUpdate) {
			const timeMs = frames.now();
			serverAheadMs = serverTimeMs - timeMs;
			fastForwardStartedAtMs = presses > fastForwardPresses ? timeMs : fastForwardStartedAtMs;
			fastForwardPresses = presses;
			const previousByKey = new Map(trackedCrawlers.map((tracked) => [tracked.crawler.key, tracked]));
			const currentKeys = new Set(newestFirst.map(({ key }) => key));
			const removed = trackedCrawlers.filter(({ crawler }) => !currentKeys.has(crawler.key));
			dustClouds = [...dustClouds, ...removed.map(({ crawler, position }) => ({ colour: crawler.colour, position, startedAtMs: timeMs }))];
			trackedCrawlers = newestFirst.map((crawler) => {
				const tracked = previousByKey.get(crawler.key) ?? { appearedAtMs: timeMs, distance: undefined, position: [0, 0] };
				return { ...tracked, crawler };
			});
		},
	};
}
