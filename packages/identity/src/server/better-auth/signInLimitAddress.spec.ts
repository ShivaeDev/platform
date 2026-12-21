import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { clientIp, hostProxy, noProxy } from "#test/better-auth/clientIp.ts";

for (const { headers, name, peer, source, traits } of [
	{
		headers: { "x-forwarded-for": "198.51.100.99, 203.0.113.20, 127.0.0.1" },
		name: "a trusted proxy's forwarded chain",
		source: "forwarded",
		traits: [],
	},
	{
		headers: { "x-forwarded-for": "198.51.100.99", "x-real-ip": "203.0.113.10" },
		name: "a trusted proxy's configured X-Real-IP header",
		source: "forwarded",
		traits: [hostProxy({ clientIpHeader: "x-real-ip" })],
	},
	{
		headers: { "x-forwarded-for": "198.51.100.99", "x-platform-client-ip": "203.0.113.10" },
		name: "a direct peer despite forged address headers",
		source: "peer",
		traits: [noProxy],
	},
	{
		headers: {},
		name: "a trusted peer without a forwarded header",
		peer: "127.0.0.2",
		source: "peer",
		traits: [hostProxy({ trustedProxy: "127.0.0.0/8" })],
	},
	{
		headers: { "x-forwarded-for": "2001:db8:abcd:12::1234" },
		name: "a trusted proxy's normalized IPv6 subnet",
		source: "forwarded",
		traits: [],
	},
]) {
	clientIp.it(
		`counted and refused sign-ins record the address source from ${name}, never the visitor's address`,
		traits,
		function* ({ recordedSignInLimits, signIn }) {
			yield* signIn(headers, peer);
			yield* signIn(headers, peer);
			yield* signIn(headers, peer);

			expect(yield* recordedSignInLimits()).toStrictEqual([
				{ address: undefined, source, status: HttpStatus.fromLiteral("Unauthorized") },
				{ address: undefined, source, status: HttpStatus.fromLiteral("Unauthorized") },
				{ address: undefined, source, status: HttpStatus.fromLiteral("TooManyRequests") },
			]);
		},
	);
}
