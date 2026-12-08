import { getIP } from "better-auth/api";
import type { ClientAddress } from "@shivaedev/http/server/clientAddress.ts";

export const PEER_IP_HEADER = "x-platform-client-ip";

export function clientIpHeaders(options: { readonly ipv6Subnet?: number | undefined }) {
	const resolved = {
		advanced: {
			ipAddress: {
				ipAddressHeaders: [PEER_IP_HEADER],
				...(options.ipv6Subnet === undefined ? {} : { ipv6Subnet: options.ipv6Subnet }),
				trustedProxies: [],
			},
		},
	};
	return (web: Request, client: ClientAddress) => {
		web.headers.delete(PEER_IP_HEADER);
		if (client.address !== undefined) {
			web.headers.set(PEER_IP_HEADER, client.address);
		}
		return { address: getIP(web, resolved), source: client.source };
	};
}
