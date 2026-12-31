import { Effect } from "effect";
import { Component, Mount } from "effect/ui";
import { ON_A_CONTROL } from "#client/chalkPointer.ts";
import { nearestSheet } from "#client/nearestSheet.ts";

function follows(node: HTMLElement) {
	const ended = new AbortController();
	const { signal } = ended;
	function leaves() {
		node.dataset.at = "away";
	}
	function moves(event: PointerEvent) {
		const { buttons, clientX, clientY, pointerType, target } = event;
		const wall = target instanceof Element && target.closest(ON_A_CONTROL) === null ? target.closest(".wall") : null;
		if (wall === null || (pointerType === "touch" && buttons === 0)) {
			leaves();
			return;
		}
		node.style.setProperty("--sheet", `${nearestSheet(wall, event)?.clientWidth ?? 0}px`);
		node.style.translate = `${clientX}px ${clientY}px`;
		node.dataset.at = "wall";
	}
	document.addEventListener("pointermove", moves, { signal });
	document.addEventListener("pointerdown", moves, { signal });
	document.addEventListener("pointerup", moves, { signal });
	document.addEventListener("pointercancel", leaves, { signal });
	document.documentElement.addEventListener("pointerleave", leaves, { signal });
	return ended;
}

// Keeps an element right at the mouse or the finger. It writes the place itself, so that no render comes between the two.
export const followsPointer = Mount.make("FollowsPointer", {}, (node: HTMLElement) =>
	Effect.as(
		Effect.acquireRelease(
			Effect.sync(() => follows(node)),
			(ended) => Effect.sync(() => ended.abort()),
		),
		Component.noop,
	),
);
