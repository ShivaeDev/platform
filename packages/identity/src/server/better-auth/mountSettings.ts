import type { BetterAuthOptions } from "better-auth";
import { Config, Duration, Effect, Redacted } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { PEER_IP_HEADER } from "#server/better-auth/setClientAddress.ts";
import { type TrustedOriginsOptions, trustedOrigins } from "#server/trustedOrigins.ts";

const STAYS_SIGNED_IN = Duration.toSeconds("90 days");

export const mountSettings = Effect.fnUntraced(function* (
	options: BetterAuthOptions,
	declared: TrustedOriginsOptions | undefined,
	nativeOrigins: readonly string[] = [],
) {
	const secret = Redacted.value(yield* Config.Redacted("BETTER_AUTH_SECRET"));
	const { configured, origin } = yield* publicOrigin;
	const browser: TrustedOriginsOptions =
		declared ?? (configured ? { allow: [origin], missing: "allow" } : { allow: [], missing: "allow", sameOrigin: true });
	// Without a configured origin, a development process accepts both loopback names on any port, as Vite's proxy and the built server serve it.
	const hostOrigins = configured ? [origin] : ["http://127.0.0.1:*", "http://localhost:*"];
	return {
		authOptions: {
			advanced: {
				useSecureCookies: origin.startsWith("https:"),
				...options.advanced,
				ipAddress: { ...options.advanced?.ipAddress, ipAddressHeaders: [PEER_IP_HEADER], trustedProxies: [] },
			},
			"baseURL":
				options.baseURL ?? (configured ? origin : { allowedHosts: ["127.0.0.1:*", "localhost:*"], fallback: origin, protocol: "http" as const }),
			secret,
			session: { ...options.session, expiresIn: STAYS_SIGNED_IN },
			// Better Auth's CSRF and callback checks trust the same browser origins identity admits, so an app lists them once.
			trustedOrigins: [...new Set([...hostOrigins, ...browser.allow, ...nativeOrigins])],
		} satisfies BetterAuthOptions,
		origin: trustedOrigins(browser),
	};
});
