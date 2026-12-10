import * as Effect from "effect/Effect";
import { acquireProxy } from "#server/adapters/makeForwardingProxy.ts";

export interface ForwardingProxyOptions {
	readonly forwardedHops?: readonly string[];
	readonly headers?: Readonly<Record<string, string>>;
	readonly localAddress?: string;
}

export const forwardingProxy = Effect.fnUntraced(function* (upstream: string, options: ForwardingProxyOptions = {}) {
	const { disconnect, hold, online, url } = yield* acquireProxy(upstream, options);
	return { disconnect, hold, online, url };
});
