import type { AnyRouter } from "@tanstack/react-router";

export const SIGN_IN = "/sign-in";
export const SIGN_UP = "/sign-up";

export function isInvitation(router: AnyRouter, pathname: string): boolean {
	return router.getMatchedRoutes(pathname)[0].some((route) => route.options.staticData?.invitation === true);
}

// Somebody who follows an invitation is usually new here, so they get the page that makes an account, if the app has one of its own.
export function invitedPage(router: AnyRouter): string {
	return SIGN_UP in router.routesByPath ? SIGN_UP : SIGN_IN;
}
