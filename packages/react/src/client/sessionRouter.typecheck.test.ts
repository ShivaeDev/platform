import { permissionGuard } from "#adapters/permissionGuard.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import type { QueryRouteRedirects } from "#queryRouteFailure.ts";
import { signInRedirect } from "#signInRedirect.ts";

// A refused page answers not found in every app, so no routing option chooses another answer.
// @ts-expect-error A refused page renders the app's notFound; there is no forbidden screen to name.
export const forbiddenScreen: SessionRouting = { forbidden: null };

// @ts-expect-error Refused routes always answer not found, so there is nothing to hide.
export const hiddenRoutes: SessionRouting = { hidden: true };

// @ts-expect-error A refused query answers not found rather than redirecting.
export const refusedRedirect: QueryRouteRedirects = { refused: () => undefined };

export const guard = permissionGuard({
	// @ts-expect-error The guard answers a refusal with not found in every app.
	hidden: true,
	session: () => null,
	signedOut: signInRedirect("/sign-in"),
});
