import { Config, ConfigProvider, Effect, Option, Result, Schema } from "effect";
import * as NetAddress from "effect/net/NetAddress";
import { TrustedProxy } from "@shivaedev/http/server/adapters/trustedProxy.ts";
import { DEFAULT_MAX_BODY_SIZE } from "@shivaedev/http/server/boundedBody.ts";
import { clientIpHeaderConfig } from "@shivaedev/http/server/clientAddress.ts";
import { TrustedProxyRequired } from "#TrustedProxyRequired.ts";

interface Options {
	readonly config?: {
		readonly host?: string;
		readonly port?: number;
		readonly socketPath?: string;
		readonly maxBodySize?: number;
		readonly trustedProxy?: string;
	};
	readonly policy?: "loopback" | undefined;
}
const BodySize = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));

// An explicit option is held to the schema of its environment variable and fails with the same config error.
function configured<T>(schema: Schema.ConstraintCodec<T, unknown>, value: unknown) {
	return Config.schema(schema).parse(ConfigProvider.fromUnknown(value, { preserveEmptyStrings: true }));
}

const configuredTrustedProxy = Effect.fnUntraced(function* (explicit: string | undefined) {
	return explicit === undefined
		? Option.getOrUndefined(yield* Config.schema(TrustedProxy, "TRUSTED_PROXY").pipe(Config.option))
		: yield* configured(TrustedProxy, explicit);
});

export const hostTransport = Effect.fn("Server.hostTransport")(function* (options: Options) {
	const bodySize =
		options.config?.maxBodySize === undefined
			? yield* Config.schema(BodySize, "MAX_BODY_SIZE").pipe(Config.withDefault(DEFAULT_MAX_BODY_SIZE))
			: yield* configured(BodySize, options.config.maxBodySize);
	const trustedProxy = options.policy === "loopback" ? undefined : yield* configuredTrustedProxy(options.config?.trustedProxy);
	const socketOnly = options.config?.socketPath !== undefined && options.config.port === undefined;
	const host = options.config?.host ?? (yield* Config.String("HOST").pipe(Config.withDefault("127.0.0.1")));
	const loopback =
		host.toLowerCase() === "localhost"
		|| Result.match(NetAddress.ipFromString(host), {
			onFailure: () => false,
			onSuccess: (address) => NetAddress.isLoopback(NetAddress.toCanonical(address)),
		});
	if (!socketOnly && options.policy !== "loopback" && !loopback && trustedProxy === undefined) {
		return yield* Effect.fail(new TrustedProxyRequired());
	}
	return { bodySize, client: { clientIpHeader: yield* clientIpHeaderConfig, trustedProxy }, host, trustedProxy };
});
