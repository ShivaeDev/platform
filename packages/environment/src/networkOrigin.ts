import { Config, Option, Result } from "effect";
import * as NetAddress from "effect/net/NetAddress";

function loopback(hostname: string): boolean {
	return (
		/(?:^|\.)localhost$/u.test(hostname)
		|| Result.match(NetAddress.ipFromString(hostname), {
			onFailure: () => false,
			onSuccess: (address) => NetAddress.isLoopback(NetAddress.toCanonical(address)),
		})
	);
}

// PUBLIC_URL when development is opened from another device: plain HTTP at an address of this machine in its network.
export const networkOrigin = Config.URL("PUBLIC_URL").pipe(
	Config.map(({ host, hostname, protocol }) => ({ host, hostname: hostname.replace(/^\[|\]$/gu, ""), protocol })),
	Config.option,
	Config.map(Option.filter(({ hostname, protocol }) => protocol === "http:" && !loopback(hostname))),
);
