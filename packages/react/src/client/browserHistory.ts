import { createBrowserHistory, type RouterHistory } from "@tanstack/react-router";
import { closeDialog } from "@shivaedev/contract/closeDialog.ts";
import { openDialog } from "@shivaedev/contract/openDialog.ts";

const ANSWERS_WITHIN = 1000;

// The browser's history, in which going back closes an open dialog first. The browser has already gone back when it says so, so the page
// returns to where it was and then closes the dialog. A dialog with its own step in the history closes by going back itself, so a second
// step back right after is let through.
export function browserHistory(): RouterHistory {
	let asked: { readonly at: number; readonly dialog: Element } | undefined;
	let returning: Element | undefined;
	function wentBack(event: PopStateEvent) {
		if (returning !== undefined) {
			event.stopImmediatePropagation();
			asked = { at: event.timeStamp, dialog: returning };
			returning = undefined;
			closeDialog();
			return;
		}
		const dialog = openDialog();
		const answers = asked !== undefined && asked.dialog === dialog && event.timeStamp - asked.at < ANSWERS_WITHIN;
		if (dialog === undefined || answers || event.state?.__TSR_index !== history.location.state.__TSR_index - 1) {
			return;
		}
		event.stopImmediatePropagation();
		returning = dialog;
		window.history.forward();
	}
	// Browsers call the window's listeners in the order they came, capturing or not, so this one comes before the router's own.
	window.addEventListener("popstate", wentBack);
	const history = createBrowserHistory();
	return history;
}
