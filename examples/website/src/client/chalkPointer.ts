import { DateTime, Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { keepsText } from "#client/keepsText.ts";
import { nearestSheet } from "#client/nearestSheet.ts";

export interface Touch {
	readonly at: DateTime.Utc;
	readonly phase: "away" | "down" | "leaves" | "lost" | "move" | "up";
	readonly x: number;
	readonly y: number;
	readonly yInPart: number;
}

const APART = 5;

export const ON_A_CONTROL = "a, button, form, input, pre, .back, .slate";

function touchOf(phase: Touch["phase"], { clientX, clientY }: PointerEvent, part: Element): Omit<Touch, "at"> {
	const { height, left, top, width } = part.getBoundingClientRect();
	return {
		phase,
		x: Math.round(((clientX - left) / width) * 1000),
		y: Math.round(((clientY - top) / width) * 1000),
		yInPart: Math.round(((clientY - top) / height) * 1000),
	};
}

function draws({ button, target }: PointerEvent) {
	return button === 0 && target instanceof Element && target.closest(ON_A_CONTROL) === null;
}

// A line that goes on to the next sheet ends there, and the easel of that sheet begins its own where the pointer was before.
function listens(part: Element, wall: HTMLElement, report: (touch: Omit<Touch, "at">) => void) {
	const ended = new AbortController();
	const { signal } = ended;
	let before: PointerEvent | undefined;
	let last: Omit<Touch, "at"> | undefined;
	let crossed = false;
	function ends(phase: "leaves" | "lost" | "up") {
		return (event: PointerEvent) => {
			before = undefined;
			if (last !== undefined) {
				last = undefined;
				report(touchOf(phase === "up" && crossed ? "leaves" : phase, event, part));
			}
		};
	}
	function begins(event: PointerEvent) {
		last = touchOf("down", event, part);
		report(last);
	}
	function presses(event: PointerEvent) {
		if (!draws(event)) {
			return;
		}
		before = event;
		crossed = false;
		if (nearestSheet(wall, event) === part) {
			wall.setPointerCapture(event.pointerId);
			begins(event);
		} else {
			report(touchOf("away", event, part));
		}
	}
	function follows(event: PointerEvent, from: PointerEvent) {
		const isHere = nearestSheet(wall, event) === part;
		if (last === undefined && isHere) {
			crossed = true;
			begins(from);
		}
		if (last === undefined) {
			return;
		}
		const touch = touchOf("move", event, part);
		if (!isHere || Math.hypot(touch.x - last.x, touch.y - last.y) >= APART) {
			last = touch;
			report(touch);
		}
		if (!isHere) {
			ends("leaves")(event);
		}
	}
	function moves(event: PointerEvent) {
		const between = event.getCoalescedEvents();
		for (const each of between.length === 0 ? [event] : between) {
			if (before === undefined) {
				return;
			}
			follows(each, before);
			before = each;
		}
	}
	keepsText(wall, signal);
	wall.addEventListener("pointerdown", presses, { signal });
	wall.addEventListener("pointermove", moves, { signal });
	wall.addEventListener("pointerup", ends("up"), { signal });
	wall.addEventListener("pointercancel", ends("lost"), { signal });
	return ended;
}

// Where a finger or a mouse touches the page, for the sheet that it is on. The margins belong to the nearest sheet.
export const chalkPointer = Mount.makeStream("ChalkPointer", {}, (node: Element) =>
	Stream.callback<Omit<Touch, "at">>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const [part, wall] = [node.closest(".part"), node.closest<HTMLElement>(".wall")];
				return part !== null && wall !== null ? listens(part, wall, (touch) => Queue.offerUnsafe(queue, touch)) : new AbortController();
			}),
			(ended) => Effect.sync(() => ended.abort()),
		),
	).pipe(Stream.mapEffect((touch) => Effect.map(DateTime.now, (at): Touch => ({ ...touch, at })))),
);
