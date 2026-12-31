import { openDialog } from "#openDialog.ts";

// Dialogs and menus close on Escape, so an open one gets that key where the person's focus is. The browser closes its own <dialog> only for
// a key that a person pressed, so that one is asked the way the browser asks it. A menu counts while it has the focus, because one that is
// always on the page would otherwise hold every step back.
export function closeDialog(): boolean {
	const focused = document.activeElement ?? document.body;
	const open = focused.closest('[role="menu"]') ?? openDialog();
	if (open === undefined) {
		return false;
	}
	if (!(open instanceof HTMLDialogElement)) {
		focused.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }));
	} else if (open.dispatchEvent(new Event("cancel", { cancelable: true }))) {
		open.close();
	}
	return true;
}
