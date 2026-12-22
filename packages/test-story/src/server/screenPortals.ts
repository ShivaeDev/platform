import { screenDialogs } from "#server/screenDialogs.ts";

// What a page shows outside its own root: open dialogs, and a corner for notices, which is a live region at the end of the page.
export function screenPortals(root: HTMLElement) {
	const corners = root.ownerDocument.body.querySelectorAll<HTMLElement>(":scope > [aria-live]");
	return [...screenDialogs(root), ...corners].filter((portal) => !(root.contains(portal) || portal.contains(root)));
}
