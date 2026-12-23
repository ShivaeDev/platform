// React reports a hook's misuse only by throwing while it renders, so a hook with no client to follow stops the render.
export function refuseUnprovidedConnection<TClient>(client: TClient | undefined): TClient {
	if (client === undefined) {
		throw new Error(
			"useClient, useConnectionStatus and the clock hooks need the app's connection. Render them under SessionApp, in a story by opening the app, or under a ConnectionProvider with the client makeClient returned. A contract that useClient asks for must be named by one of the app's client modules",
		);
	}
	return client;
}
