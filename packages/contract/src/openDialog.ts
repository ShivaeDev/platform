// A notice in the corner is a dialog that leaves the page usable, and says so.
const OPEN = 'dialog[open], [role$="dialog"]:not([aria-modal="false"])';

// An app writes inert on a closed dialog that stays in the page, such as a drawer that only moved off the screen. aria-hidden says nothing,
// because an open dialog has it while its own menu is open. The styles are read one by one, because an iPhone has checkVisibility only from
// iOS 17.4 on: visibility is inherited, and the other two hide what is inside without changing its own style.
function visible(dialog: Element): boolean {
	if (dialog.closest("[inert]") !== null) {
		return false;
	}
	for (let each: Element | null = dialog; each !== null; each = each.parentElement) {
		const { display, opacity } = window.getComputedStyle(each);
		if (display === "none" || opacity === "0") {
			return false;
		}
	}
	return window.getComputedStyle(dialog).visibility !== "hidden";
}

export function openDialog(): Element | undefined {
	return [...document.querySelectorAll(OPEN)].filter(visible).at(-1);
}
