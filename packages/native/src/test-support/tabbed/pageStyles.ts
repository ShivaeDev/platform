import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";

// The test DOM knows no transitions. While a browser fades an element out, the element's style names the end and its computed style does not.
export const fade = Effect.acquireRelease(
	Effect.sync(() => {
		const { getComputedStyle } = window;
		let fading = true;
		window.getComputedStyle = (element, pseudo) => {
			const style = getComputedStyle.call(window, element, pseudo);
			return fading && element.matches("[data-fading]") ? Object.create(style, { opacity: { value: "0.9" } }) : style;
		};
		return {
			ends: () => {
				fading = false;
				document.querySelector("[data-fading]")?.dispatchEvent(new Event("transitionend", { bubbles: true }));
			},
			restore: () => {
				window.getComputedStyle = getComputedStyle;
			},
		};
	}),
	({ restore }) => Effect.sync(restore),
);

export const safeAreas = Effect.acquireRelease(
	Effect.sync(() => {
		const style = document.createElement("style");
		style.textContent = readFileSync(join(import.meta.dirname, "../../../safe-area.css"), "utf8");
		document.head.append(style);
		return style;
	}),
	(style) => Effect.sync(() => style.remove()),
);

// An app gives the bar of a phone a class that hides it on a wide page. The test DOM keeps the styles that it worked out until the page
// changes, so a media query would not hear of a wider window.
export const phoneOnly = Effect.acquireRelease(
	Effect.sync(() => {
		const { getComputedStyle } = window;
		window.getComputedStyle = (element, pseudo) => {
			const style = getComputedStyle.call(window, element, pseudo);
			return window.innerWidth >= 800 && element.matches(".phone-only") ? Object.create(style, { display: { value: "none" } }) : style;
		};
		return getComputedStyle;
	}),
	(before) =>
		Effect.sync(() => {
			window.getComputedStyle = before;
		}),
);

export const standing = Effect.acquireRelease(
	Effect.sync(() => {
		const { innerHeight, innerWidth } = window;
		Object.assign(window, { innerHeight: 874, innerWidth: 402 });
		return { innerHeight, innerWidth };
	}),
	(before) => Effect.sync(() => void Object.assign(window, before)),
);
