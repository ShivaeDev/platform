import { redirect } from "@tanstack/react-router";
import { type SignInLocation, signInSearch } from "@shivaedev/client/signInSearch.ts";
import type { QueryRouteRedirect } from "#queryRouteFailure.ts";

declare module "@tanstack/react-router" {
	interface HistoryState {
		readonly __platformSessionEnded?: boolean;
	}
}

// The sign-in page this leads to keeps the visitor even while the auth owner still reports the session the server has ended, since the guard would otherwise send them back to the page that sent them here.
export function signInRedirect(to: string): (location: SignInLocation) => QueryRouteRedirect {
	return (location) => redirect({ search: signInSearch(location), state: { __platformSessionEnded: true }, to });
}
