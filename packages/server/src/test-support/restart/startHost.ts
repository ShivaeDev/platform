import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { hostProcess } from "@shivaedev/test-kits/host/process.ts";

export function startHost(port = 0, beforeStart = Effect.void) {
	return hostProcess({
		args: [String(port)],
		beforeStart,
		execArgv: ["--conditions=@shivaedev/source"],
		module: new URL("./process.ts", import.meta.url),
	}).pipe(
		Effect.provide(NodeServices.layer),
		Effect.map((host) => ({ ...host, port: Number(new URL(host.url).port) })),
	);
}
