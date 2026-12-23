// React reports a hook's misuse only by throwing while it renders, so a hook with nothing to read stops the render.
export function refuseOutsideApp<TProvided>(provided: TProvided | undefined): TProvided {
	if (provided === undefined) {
		throw new Error(
			"useAuth, useSignOut, useClient, useConnectionStatus and the clock hooks need the app around them. Render them under SessionApp or, in a story, by opening the app. All but the first two also work under a ConnectionProvider with the client makeClient returned. A contract that useClient asks for must be named by one of the app's client modules",
		);
	}
	return provided;
}
