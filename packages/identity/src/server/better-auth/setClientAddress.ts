import type { ClientAddress } from "@shivaedev/http/server/clientAddress.ts";

export const PEER_IP_HEADER = "x-platform-client-ip";

export function setClientAddress(web: Request, client: ClientAddress) {
	web.headers.delete(PEER_IP_HEADER);
	if (client.address !== undefined) {
		web.headers.set(PEER_IP_HEADER, client.address);
	}
}
