import { Option } from "effect";
import { localTransport } from "#server/adapters/local.ts";
import type { OriginPolicy, OriginRequest, TrustedOriginsOptions } from "#server/origin.ts";

export function trustedOrigins(options: TrustedOriginsOptions): OriginPolicy {
	function sameOrigin(request: OriginRequest) {
		return (
			options.sameOrigin === true
			&& localTransport(request.trustedProxy)({ headers: request.headers, remoteAddress: request.remoteAddress ?? Option.none() })
		);
	}
	return Object.assign(
		(request: OriginRequest) =>
			Option.match(request.origin, {
				onNone: () => options.missing === "allow",
				onSome: (value) => options.allow.includes(value) || sameOrigin(request),
			}),
		{ trustedOrigins: options.allow },
	);
}
