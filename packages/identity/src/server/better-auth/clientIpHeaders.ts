import { getIP } from "better-auth/api";
import { Effect } from "effect";
import { clientAddress } from "#server/clientAddress.ts";

export const PEER_IP_HEADER = "x-platform-client-ip";

export function clientIpHeaders(options: {
	readonly clientIpHeader: string;
	readonly ipv6Subnet?: number | undefined;
	readonly trustedProxy?: string | undefined;
}) {
	const resolve = clientAddress(options);
	const resolved = {
		advanced: {
			ipAddress: {
				ipAddressHeaders: [PEER_IP_HEADER],
				...(options.ipv6Subnet === undefined ? {} : { ipv6Subnet: options.ipv6Subnet }),
				trustedProxies: [],
			},
		},
	};
	return Effect.fnUntraced(function* (web: Request) {
		web.headers.delete(PEER_IP_HEADER);
		const client = yield* resolve(web.headers);
		if (client.address !== undefined) {
			web.headers.set(PEER_IP_HEADER, client.address);
		}
		return { address: getIP(web, resolved), source: client.source };
	});
}
