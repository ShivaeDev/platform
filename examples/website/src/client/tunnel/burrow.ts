import type { HtmlSubscription } from "effect/ui/html";
import { sizeAt } from "#client/tunnel/along.ts";
import type { Crawler } from "#client/tunnel/crawlersOf.ts";
import { crawls, puffs } from "#client/tunnel/digs.ts";
import { laidOut } from "#client/tunnel/laidOut.ts";
import { queued } from "#client/tunnel/queued.ts";
import { isRushed, rushed, smooth } from "#client/tunnel/rushed.ts";
import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/janitor.ts";

type Point = readonly [number, number];

const FALLS_MS = 800;
const PUFFS_MS = 600;
// Of the tunnel's time, which goes many times faster during a rush.
const PUFFS_SECONDS = 45;

interface Known {
	at: Point;
	readonly crawler: Crawler;
	readonly since: number;
	way: number | undefined;
}

// Paints everybody on the way to the janitor, each where its own age has brought it, for as long as the tunnel is on the screen.
export function burrow(canvas: HTMLCanvasElement, frames: HtmlSubscription.AnimationFrames) {
	const brush = canvas.getContext("2d");
	const known = new Map<string, Known>();
	const gone: { readonly at: Point; readonly colour: Crawler["colour"]; readonly since: number }[] = [];
	let [crawlers, aheadOfFrames]: [readonly Crawler[], number] = [[], 0];
	let [rush, rushes] = [Number.NEGATIVE_INFINITY, 0];
	let sheet = laidOut(canvas);
	let sleeps: (() => void) | undefined;

	function fallsFrom({ part, x, y }: Crawler): Point | undefined {
		const from = canvas.closest(".wall")?.querySelector(`[data-part="${part}"]`)?.getBoundingClientRect();
		const to = canvas.getBoundingClientRect();
		return from && [from.left - to.left + (x * from.width) / 1000, from.top - to.top + (y * from.width) / 1000];
	}

	function moves(each: Known, target: number, now: number, seconds: number) {
		each.way = each.way === undefined || isRushed(now - rush) ? target : each.way + (target - each.way) * 0.2;
		const [x, y] = sheet.way.at(each.way);
		const share = (now - each.since) / FALLS_MS;
		const from = share < 1 && seconds < 5 ? fallsFrom(each.crawler) : undefined;
		const laid = y + each.crawler.lane * 4;
		each.at = from ? [from[0] + (x - from[0]) * smooth(share), from[1] + (laid - from[1]) * share * share] : [x, laid];
	}

	function walks(on: CanvasRenderingContext2D, now: number) {
		const clock = now + aheadOfFrames + 1000 * rushed(now - rush);
		const ways = queued(crawlers, { clock, length: sheet.way.length });
		const heads = new Map(crawlers.map(({ key, line }) => [line, key]));
		const own = crawlers.find(({ isOwn }) => isOwn)?.line;
		for (const [index, crawler] of crawlers.entries()) {
			const each = known.get(crawler.key);
			if (each === undefined) {
				continue;
			}
			const seconds = (clock - crawler.born) / 1000;
			const over = isRushed(now - rush) ? (seconds - JANITOR_COMES_AFTER_SECONDS) / PUFFS_SECONDS : 0;
			moves(each, ways[index] ?? 0, now, seconds);
			if (over > 0) {
				puffs(on, crawler.colour, each.at, Math.min(1, over));
				continue;
			}
			const far = sheet.far * sizeAt(seconds);
			crawls(on, crawler, {
				ahead: sheet.way.at((each.way ?? 0) + 6),
				at: each.at,
				far,
				isHead: heads.get(crawler.line) === crawler.key,
				isYou: own === crawler.line,
				seconds: now / 1000,
			});
		}
	}

	function paints(now: number) {
		if (brush === null || sheet.width === 0) {
			return;
		}
		brush.setTransform(sheet.ratio, 0, 0, sheet.ratio, 0, 0);
		brush.clearRect(0, 0, canvas.width, canvas.height);
		brush.lineCap = "round";
		brush.lineJoin = "round";
		brush.drawImage(sheet.ground, 0, 0, sheet.width, sheet.height);
		walks(brush, now);
		for (const { at, colour, since } of gone) {
			puffs(brush, colour, at, Math.min(1, (now - since) / PUFFS_MS));
		}
		gone.splice(0, gone.findLastIndex(({ since }) => now - since > PUFFS_MS) + 1);
	}

	const resized = new ResizeObserver(() => {
		if (canvas.parentElement?.clientWidth !== sheet.width) {
			sheet = laidOut(canvas);
		}
	});
	if (canvas.parentElement !== null) {
		resized.observe(canvas.parentElement);
	}
	const seen = new IntersectionObserver((entries) => {
		sleeps?.();
		sleeps = entries.at(-1)?.isIntersecting === true ? frames.listen(paints) : undefined;
	});
	seen.observe(canvas);

	return {
		shows(latest: readonly Crawler[], serverTime: number, pressed: number) {
			const now = frames.now();
			aheadOfFrames = serverTime - now;
			rush = pressed > rushes ? now : rush;
			rushes = pressed;
			const keys = new Set(latest.map(({ key }) => key));
			for (const [key, { at, crawler }] of known) {
				if (!keys.has(key)) {
					known.delete(key);
					gone.push({ at, colour: crawler.colour, since: now });
				}
			}
			for (const crawler of latest) {
				known.set(crawler.key, { at: [0, 0], since: now, way: undefined, ...known.get(crawler.key), crawler });
			}
			crawlers = latest;
		},
		stops() {
			resized.disconnect();
			seen.disconnect();
			sleeps?.();
		},
	};
}
