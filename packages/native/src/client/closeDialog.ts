import { openDialog } from "#client/openDialog.ts";

// Dialogs close on Escape, so an open one gets that key where the person's focus is. The browser closes its own <dialog> only for a key
// that a person pressed, so that one is asked the way the browser asks it.
export function closeDialog(): boolean {
	const dialog = openDialog();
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
