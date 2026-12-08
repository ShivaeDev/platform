import { Option } from "effect";
import { localTransport } from "#server/adapters/local.ts";
import type { OriginPolicy, OriginRequest } from "#server/origin.ts";

export interface TrustedOriginsOptions {
	readonly allow: readonly string[];
	readonly missing: "allow" | "reject";
	readonly sameOrigin?: { readonly trustedProxy?: string | undefined };
}

export function trustedOrigins(options: TrustedOriginsOptions): OriginPolicy {
	const sameOrigin = options.sameOrigin === undefined ? undefined : localTransport(options.sameOrigin.trustedProxy);
	return Object.assign(
		(request: OriginRequest) =>
			Option.match(request.origin, {
				onNone: () => options.missing === "allow",
				onSome: (value) =>
					options.allow.includes(value) || sameOrigin?.({ headers: request.headers, remoteAddress: request.remoteAddress ?? Option.none() }) === true,
			}),
		{ trustedOrigins: options.allow },
	);
}
