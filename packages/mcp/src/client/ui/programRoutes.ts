import { Route } from "effect/ui";

// The addresses of `programPages`, for the app's `Route.union`. The sign-in of a program leads to the first.
export const programRoutes = {
	ConnectedAppsPage: Route.make("/connected-apps"),
	ConsentPage: Route.make("/consent"),
};
