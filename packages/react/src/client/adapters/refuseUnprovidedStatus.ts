import type { ActiveClient } from "@shivaedev/contract/clientActivity.ts";

// React reports a hook's misuse only by throwing while it renders, so a status read with no client to follow stops the render.
export function refuseUnprovidedStatus(client: ActiveClient | undefined): ActiveClient {
	if (client === undefined) {
		throw new Error(
			"useConnectionStatus needs a connection; render it under SessionApp or under a ConnectionProvider with the client makeClient returned",
		);
	}
	return client;
}
