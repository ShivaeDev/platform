// React reports a hook's misuse only by throwing while it renders, so a hook with no client to follow stops the render.
export function refuseUnprovidedConnection<TClient>(client: TClient | undefined): TClient {
	if (client === undefined) {
		throw new Error(
			"useConnectionStatus and the clock hooks need a connection; render them under SessionApp or under a ConnectionProvider with the client makeClient returned",
		);
	}
	return client;
}
