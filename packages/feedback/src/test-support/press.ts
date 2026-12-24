import { Effect } from "effect";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";

// As a browser does it for a finger or a mouse: the driver's own click sends no pointer events.
export function press(name: string) {
	return Effect.promise(() =>
		reactAct(() => {
			const button = [...document.querySelectorAll("button")].find(({ textContent }) => textContent === name);
			if (button === undefined) {
				throw new Error(`The page has no button ${name}`);
			}
			button.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
			button.click();
			return Promise.resolve();
		}),
	);
}
