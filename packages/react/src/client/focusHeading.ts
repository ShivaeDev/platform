import type { RefObject } from "react";

export type ShownPath = RefObject<string | undefined>;

// The first page of a visit is left alone, because the browser announces that one itself.
export function movedTo(path: string, shownRef: ShownPath): boolean {
	const moved = shownRef.current !== undefined && shownRef.current !== path;
	shownRef.current = path;
	return moved;
}

// A link that is gone with its page leaves the focus on nothing, so a screen reader says nothing and the next Tab starts at the top. A link that
// stays, such as one in a menu, keeps the focus, and the announcer says the heading instead. A page that still loads has its heading later, and by
// then somebody may have moved on to a field or a button, which keeps the focus in silence.
export function focusHeading(announcer: HTMLElement): () => void {
	const { activeElement: before, body } = document;
	announcer.textContent = "";
	function settled(): boolean {
		const { activeElement } = document;
		const kept = activeElement !== null && activeElement !== body;
		if (kept && activeElement !== before) {
			return true;
		}
		const heading = document.querySelector<HTMLElement>("main h1") ?? document.querySelector<HTMLElement>("h1");
		if (heading === null) {
			return false;
		}
		if (kept) {
			announcer.textContent = heading.textContent;
		} else {
			heading.tabIndex = -1;
			heading.style.outline = "none";
			heading.focus({ preventScroll: true });
		}
		return true;
	}
	const watch = new MutationObserver(() => settled() && watch.disconnect());
	if (!settled()) {
		watch.observe(body, { childList: true, subtree: true });
	}
	return () => watch.disconnect();
}
