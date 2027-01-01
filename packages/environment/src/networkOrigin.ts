import { Config, Option } from "effect";
import { loopbackAddress } from "#loopbackAddress.ts";

function loopback(hostname: string) {
	return /(?:^|\.)localhost$/u.test(hostname) || loopbackAddress(hostname);
}

// PUBLIC_URL when development is opened from another device: plain HTTP at an address of this machine in its network.
export const networkOrigin = Config.URL("PUBLIC_URL").pipe(
	Config.map(({ host, hostname, protocol }) => ({ host, hostname: hostname.replace(/^\[|\]$/gu, ""), protocol })),
	Config.option,
	Config.map(Option.filter(({ hostname, protocol }) => protocol === "http:" && !loopback(hostname))),
);
