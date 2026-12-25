import type { RefObject } from "react";

export type ShownPath = RefObject<string | undefined>;

// A link that is gone with its page leaves the focus on nothing, so a screen reader says nothing and the next Tab starts at the top. A link that
// stays, such as one in a menu, keeps the focus, and the announcer says the heading instead. The first page of a visit is left alone, because the
// browser announces that one itself.
export function focusHeading(path: string, shownRef: ShownPath, announcer: HTMLElement): void {
	const moved = shownRef.current !== undefined && shownRef.current !== path;
	shownRef.current = path;
	const { activeElement, body } = document;
	if (!moved) {
		return;
	}
	const heading = document.querySelector<HTMLElement>("main h1") ?? document.querySelector<HTMLElement>("h1");
	const kept = activeElement !== null && activeElement !== body;
	announcer.textContent = kept ? (heading?.textContent ?? "") : "";
	if (heading !== null && !kept) {
		heading.tabIndex = -1;
		heading.style.outline = "none";
		heading.focus({ preventScroll: true });
	}
}
