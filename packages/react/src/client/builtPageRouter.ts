import { type AnyRouter, createMemoryHistory } from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ClientApp } from "#client/app.ts";
import { invitedPage, isInvitation } from "#client/invitedPage.ts";
import type { SessionRouting, sessionRouter } from "#client/sessionRouter.ts";
import { signedOutRouter } from "#client/signedOutRouter.ts";

// The build has no code to fill in, so it renders a page at the address its route is written with, and an invitation as the page its guard sends a visitor to.
function builtAddress(router: AnyRouter, pathname: string): string {
	const address = router.getMatchedRoutes(pathname)[0].at(-1)?.fullPath ?? pathname;
	return isInvitation(router, pathname) ? `${invitedPage(router)}?${new URLSearchParams({ returnTo: address })}` : address;
}

export function builtPageRouter(
	app: ClientApp,
	routing: SessionRouting,
	registry: AtomRegistry.AtomRegistry,
	pathname: string,
): ReturnType<typeof sessionRouter> {
	const history = createMemoryHistory({ initialEntries: [pathname] });
	const router = signedOutRouter(app, { ...routing, history }, registry);
	history.replace(builtAddress(router, pathname));
	router.updateLatestLocation();
	// The router leaves a page whose search the route completes for that completed address, and the build does not follow.
	const { pathname: to } = router.latestLocation;
	history.replace(router.buildLocation({ _includeValidateSearch: true, params: true, search: true, to }).href);
	return router;
}
