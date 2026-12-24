import type { RouterHistory } from "@tanstack/react-router";
import { SIGN_IN, SIGN_UP } from "#client/invitedPage.ts";

// A visitor who signed in at the sign-in or sign-up route continues to the location sign-in was asked to return to.
export function returnTarget(history: RouterHistory | undefined): string | undefined {
	const location = history?.location ?? window.location;
	return location.pathname === SIGN_IN || location.pathname === SIGN_UP ? (new URLSearchParams(location.search).get("returnTo") ?? "/") : undefined;
}
