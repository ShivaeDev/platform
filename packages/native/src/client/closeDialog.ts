const OPEN = 'dialog[open], [role="alertdialog"], [role="dialog"]';

// An iPhone has checkVisibility from iOS 17.4 on. Visibility is inherited; the other two hide what is inside without changing its own style.
function visible(dialog: Element): boolean {
	for (let each: Element | null = dialog; each !== null; each = each.parentElement) {
		const { display, opacity } = window.getComputedStyle(each);
		if (display === "none" || opacity === "0") {
			return false;
		}
	}
	return window.getComputedStyle(dialog).visibility !== "hidden";
}

// Dialogs close on Escape, so an open one gets that key where the person's focus is. The browser closes its own <dialog> only for a key
// that a person pressed, so that one is asked the way the browser asks it.
export function closeDialog(): boolean {
	const dialog = [...document.querySelectorAll(OPEN)].filter(visible).at(-1);
	if (dialog === undefined) {
		return false;
	}
	if (!(dialog instanceof HTMLDialogElement)) {
		(document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }));
	} else if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) {
		dialog.close();
	}
	return true;
}
