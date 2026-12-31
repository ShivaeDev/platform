import type { HtmlSubscription } from "effect/ui/html";
import { boundsOf } from "#client/painting/boundsOf.ts";
import { grain } from "#client/painting/grain.ts";
import type { Mark } from "#client/painting/marks.ts";
import { isCalm, isSame, progress, type Seen } from "#client/painting/seen.ts";
import { strokeMark } from "#client/painting/strokeMark.ts";

// Paints the lines and rubs of one sheet in the order in which they began. What no longer changes stays on a second canvas, so a frame
// paints only what comes after it.
export function painter(canvas: HTMLCanvasElement, frames: HtmlSubscription.AnimationFrames) {
	const brush = canvas.getContext("2d");
	const still = document.createElement("canvas");
	const under = still.getContext("2d");
	const ratio = Math.min(2, window.devicePixelRatio);
	const seen = new Map<string, Seen>();
	let marks: readonly Mark[] = [];
	let kept: readonly Mark[] = [];
	let place = "";
	let sleeps: (() => void) | undefined;
	let rests = 0;
	const dust = grain(canvas, ratio, () => {
		kept = [];
		place = "";
		wakes();
	});

	function wakes() {
		sleeps ??= frames.listen(paints);
	}

	function lays() {
		const { height, left, top, width } = boundsOf(marks);
		const scale = ((canvas.parentElement?.clientWidth ?? 0) * ratio) / 1000;
		const now = [height, left, top, width, scale].join(" ");
		if (now !== place) {
			place = now;
			kept = [];
			for (const each of [canvas, still]) {
				each.width = Math.round(width * scale);
				each.height = Math.round(height * scale);
			}
			Object.assign(canvas.style, { height: `${height / 10}cqw`, left: `${left / 10}cqw`, top: `${top / 10}cqw`, width: `${width / 10}cqw` });
		}
		for (const each of [brush, under]) {
			each?.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
		}
		return scale;
	}

	function copies(on: CanvasRenderingContext2D) {
		on.save();
		on.resetTransform();
		on.globalAlpha = 1;
		on.globalCompositeOperation = "copy";
		on.drawImage(still, 0, 0);
		on.restore();
	}

	function sees(mark: Mark, now: number): Seen {
		const last = seen.get(mark.key);
		if (last !== undefined && isSame(mark, last.mark)) {
			return last;
		}
		const one = { from: last?.mark.how === mark.how ? last.mark.way : 0, isLonger: last !== undefined, mark, since: now };
		seen.set(mark.key, one);
		return one;
	}

	function settles(on: CanvasRenderingContext2D, calm: readonly Seen[], now: number, scale: number) {
		if (kept.length > calm.length || kept.some((mark, index) => !isSame(mark, calm[index]?.mark))) {
			kept = [];
			on.clearRect(-9999, -9999, 99_999, 99_999);
		}
		for (const one of calm.slice(kept.length)) {
			strokeMark(on, one, { dust, now, scale });
		}
		kept = calm.map(({ mark }) => mark);
	}

	function paints(now: number) {
		if (brush === null || under === null || now < rests) {
			return;
		}
		const began = frames.now();
		const scale = lays();
		const all = marks.map((mark) => sees(mark, now));
		const moving = all.findIndex((one) => !isCalm(one, now));
		const calm = all.slice(0, moving === -1 ? undefined : moving);
		// A finger on an empty sheet has nothing to smudge, and an empty canvas cannot be copied.
		if (still.width > 0 && still.height > 0) {
			settles(under, calm, now, scale);
			copies(brush);
			for (const one of all.slice(calm.length)) {
				strokeMark(brush, one, { dust, now, scale });
			}
		}
		const ended = frames.now();
		rests = ended + 2 * (ended - began);
		if (all.every((one) => progress(one, now) === 1)) {
			sleeps?.();
			sleeps = undefined;
		}
	}

	const resized = new ResizeObserver(wakes);
	if (canvas.parentElement !== null) {
		resized.observe(canvas.parentElement);
	}
	return {
		shows(latest: readonly Mark[]) {
			if (latest.length !== marks.length || latest.some((mark, index) => !isSame(mark, marks[index]))) {
				marks = latest;
				wakes();
			}
		},
		stops() {
			resized.disconnect();
			sleeps?.();
		},
	};
}
