const DIALOG_SELECTOR = 'dialog,[role="dialog"],[role="alertdialog"]';

export function screenDialogs(root: HTMLElement) {
	return [...root.ownerDocument.body.querySelectorAll<HTMLElement>(DIALOG_SELECTOR)].filter((dialog) => !dialog.matches("dialog:not([open])"));
}
