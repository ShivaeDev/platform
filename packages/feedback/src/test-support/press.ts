import { Effect } from "effect";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";

// As a browser does it for a finger or a mouse: the driver's own click sends no pointer events.
export function press(name: string) {
	const presses = Effect.sync(() => {
		const button = [...document.querySelectorAll("button")].find(({ textContent }) => textContent === name);
		if (button === undefined) {
			throw new Error(`The page has no button ${name}`);
		}
		button.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
		button.click();
	});
	return Effect.andThen(presses, painted);
}
