import { Effect, Stream } from "effect";
import { HostVersion } from "@shivaedev/contract/HostVersion.ts";
import { LiveSync } from "@shivaedev/contract/LiveSync.ts";

// Every host serves these beside its own RPCs. The redaction policy reads them here too: it masks the whole failure of an RPC it does not know, and no client could read that.
export const hostRpcs = HostVersion.application.merge(LiveSync.application);

export function hostRpcHandlers(script: string | undefined) {
	return hostRpcs.toLayer({
		"platform.hostVersion.watch": () => (script === undefined ? Stream.never : Stream.concat(Stream.succeed(script), Stream.never)),
		"platform.liveSync.request": () => Effect.void,
	});
}
