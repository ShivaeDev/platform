import type { BetterAuthOptions } from "better-auth";
import { Config, Effect, Redacted } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { PEER_IP_HEADER } from "#server/better-auth/clientIpHeaders.ts";

export const mountSettings = Effect.fnUntraced(function* (options: BetterAuthOptions) {
	const secret = Redacted.value(yield* Config.Redacted("BETTER_AUTH_SECRET"));
	const { configured, origin } = yield* publicOrigin;
	const rateLimitEnabled = yield* Config.Boolean("AUTH_RATE_LIMIT_ENABLED").pipe(Config.withDefault(true));
	return {
		authOptions: {
			advanced: {
				useSecureCookies: configured && origin.startsWith("https:"),
				...options.advanced,
				ipAddress: { ...options.advanced?.ipAddress, ipAddressHeaders: [PEER_IP_HEADER], trustedProxies: [] },
			},
			// Without a configured origin, a development process accepts both loopback names on any port, as Vite's proxy and the built server serve it.
			"baseURL": options.baseURL ?? (configured ? origin : { allowedHosts: ["127.0.0.1:*", "localhost:*"], protocol: "http" as const }),
			secret,
			trustedOrigins: options.trustedOrigins ?? (configured ? [origin] : ["http://127.0.0.1:*", "http://localhost:*"]),
		} satisfies BetterAuthOptions,
		rateLimitEnabled,
	};
});
