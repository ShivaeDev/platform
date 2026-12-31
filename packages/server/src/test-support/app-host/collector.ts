import { Effect } from "effect";
import { flushHost } from "@shivaedev/test-story/server/flushHost.ts";
import { type OtlpReceiverOptions, otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { finishExports } from "#test/app-host/finishExports.ts";
import { type HostState, runningOf } from "#test/app-host/state.ts";

export interface CollectorOptions extends Pick<OtlpReceiverOptions, "answer" | "status"> {
	readonly env?: Readonly<Record<string, string>>;
}

export const collectsTraces = Effect.fnUntraced(function* (host: HostState, { env, ...options }: CollectorOptions = {}) {
	host.collector = yield* otlpReceiver({ ...options, path: "/base/v1/traces" });
	Object.assign(host.env, { "OTEL_EXPORTER_OTLP_ENDPOINT": `${host.collector.url}/base/` }, env);
});

export function collectorOf({ collector }: { readonly collector?: HostState["collector"] | undefined }) {
	return collector ?? Effect.runSync(Effect.die(new Error("Give the host a collector first")));
}

export function flush(host: HostState) {
	return Effect.suspend(() => finishExports(Effect.provideContext(flushHost, runningOf(host).context)));
}
