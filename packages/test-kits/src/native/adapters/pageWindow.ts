import { Effect } from "effect";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";

interface Size {
	readonly height: number;
	readonly width: number;
}

const KEYBOARD = 300;

function resize({ height, width }: Size) {
	window.innerHeight = height;
	window.innerWidth = width;
	window.dispatchEvent(new Event("resize"));
}

// The size of the page on the phone. Android makes the page shorter by the keyboard, and an iPhone lays the keyboard over the page.
export const pageWindow = Effect.fnUntraced(function* (system: PhoneSystem) {
	const before = { height: window.innerHeight, width: window.innerWidth };
	let full = before;
	let covered = 0;
	function change(size: Size, keyboard: number) {
		return Effect.sync(() => {
			const moves = size !== full || keyboard !== covered;
			full = size;
			covered = keyboard;
			if (moves) {
				resize({ height: full.height - covered, width: full.width });
			}
		});
	}
	yield* Effect.addFinalizer(() => Effect.sync(() => resize(before)));
	return {
		closesKeyboard: () => change(full, 0),
		opensKeyboard: () => change(full, system === "Android" ? KEYBOARD : 0),
		turns: () => Effect.suspend(() => change({ height: full.width, width: full.height }, covered)),
	};
});
