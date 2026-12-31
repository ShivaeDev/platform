import { Effect } from "effect";
import { Component, Mount } from "effect/ui";
import { ON_A_CONTROL } from "#client/chalkPointer.ts";

function follows(node: HTMLElement) {
	const ended = new AbortController();
	const { signal } = ended;
	function leaves() {
		node.dataset.at = "away";
	}
	function moves({ buttons, clientX, clientY, pointerType, target }: PointerEvent) {
		const isOnWall = target instanceof Element && target.closest(".wall") !== null && target.closest(ON_A_CONTROL) === null;
		if (!isOnWall || (pointerType === "touch" && buttons === 0)) {
			leaves();
			return;
		}
		node.style.setProperty("--sheet", `${target.closest(".wall")?.querySelector(".part")?.clientWidth ?? 0}px`);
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
