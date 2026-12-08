import type { ActiveClient } from "@shivaedev/contract/clientActivity.ts";

// React reports a hook's misuse only by throwing while it renders, so a status read with no client to follow stops the render.
export function refuseUnroutedStatus(client: ActiveClient | undefined): ActiveClient {
	if (client === undefined) {
		throw new Error("useConnectionStatus needs a client outside a session router; pass the client makeClient returned");
	}
	return client;
}
