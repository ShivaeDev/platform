import type { personVerbs } from "#test/personVerbs.ts";

const LONG = 10_000;
const AT = { bubbles: true, cancelable: true, clientX: 9, clientY: 9 };

let start = 0;

function tap(on: HTMLElement | undefined, count: number, at: number) {
	for (const event of [new PointerEvent("pointerdown", AT), new MouseEvent("click", { ...AT, detail: count })]) {
		Object.defineProperty(event, "timeStamp", { value: at });
		on?.dispatchEvent(event);
	}
}

// Two taps of a finger on the same spot. The browser decides what lies below it, so the story names both, and says
// whether the first still stands where it was tapped.
export function tapsOf({ acts, controls }: Pick<ReturnType<typeof personVerbs>, "acts" | "controls">) {
	return function* (first: string, second: string, millisBetween: number, stands = false) {
		start += LONG;
		const [tapped] = controls(first);
		document.elementFromPoint = () => (stands && tapped !== undefined ? tapped : null);
		yield* acts(`the person taps ${first}`, () => tap(tapped, 1, start));
		yield* acts(`the person taps ${second} ${millisBetween} ms later`, () => tap(controls(second)[0], 2, start + millisBetween));
	};
}
