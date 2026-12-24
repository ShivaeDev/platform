import type { RouterHistory } from "@tanstack/react-router";
import { useEffect } from "react";
import { closeDialog } from "@shivaedev/contract/closeDialog.ts";
import { openDialog } from "@shivaedev/contract/openDialog.ts";

const ANSWERS_WITHIN = 1000;

// The browser has already gone back when it says so, so the page returns to where it was and then closes the dialog. The router hears of
// neither. A dialog with its own step in the history closes by going back itself, so a second step back right after is let through.
function closeOnBack(history: RouterHistory) {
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
	// The router listens on the window too, and a capturing listener hears of it first.
	window.addEventListener("popstate", wentBack, { capture: true });
	return () => window.removeEventListener("popstate", wentBack, { capture: true });
}

export function useBackClosesDialog({ history }: { readonly history: RouterHistory }): void {
	useEffect(() => closeOnBack(history), [history]);
}
