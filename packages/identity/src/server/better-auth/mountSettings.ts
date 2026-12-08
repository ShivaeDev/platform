import type { BetterAuthOptions } from "better-auth";
import { Config, Effect, Redacted } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { PEER_IP_HEADER } from "#server/better-auth/clientIpHeaders.ts";
import type { OriginPolicy } from "#server/origin.ts";
import { trustedOrigins } from "#server/trustedOrigins.ts";

export const mountSettings = Effect.fnUntraced(function* (
	options: BetterAuthOptions,
	declared: OriginPolicy | undefined,
	nativeOrigins: readonly string[] = [],
) {
	const secret = Redacted.value(yield* Config.Redacted("BETTER_AUTH_SECRET"));
	const { configured, origin } = yield* publicOrigin;
	const rateLimitEnabled = yield* Config.Boolean("AUTH_RATE_LIMIT_ENABLED").pipe(Config.withDefault(true));
	const browser =
		declared
		?? (configured ? trustedOrigins({ allow: [origin], missing: "allow" }) : trustedOrigins({ allow: [], missing: "allow", sameOrigin: true }));
	// Without a configured origin, a development process accepts both loopback names on any port, as Vite's proxy and the built server serve it.
	const hostOrigins = configured ? [origin] : ["http://127.0.0.1:*", "http://localhost:*"];
	return {
		authOptions: {
			advanced: {
				useSecureCookies: origin.startsWith("https:"),
				...options.advanced,
				ipAddress: { ...options.advanced?.ipAddress, ipAddressHeaders: [PEER_IP_HEADER], trustedProxies: [] },
			},
			"baseURL": options.baseURL ?? (configured ? origin : { allowedHosts: ["127.0.0.1:*", "localhost:*"], protocol: "http" as const }),
			secret,
			// Better Auth's CSRF and callback checks trust the same browser origins identity admits, so an app lists them once.
			trustedOrigins: [...new Set([...hostOrigins, ...(browser.trustedOrigins ?? []), ...nativeOrigins])],
		} satisfies BetterAuthOptions,
		origin: browser,
		rateLimitEnabled,
	};
});
