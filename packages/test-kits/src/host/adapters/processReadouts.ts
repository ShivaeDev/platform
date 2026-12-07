import type { ChildProcess } from "node:child_process";
import process from "node:process";
import { Effect, Option, Predicate, Schema } from "effect";
import { receiveHostMessage } from "#host/adapters/process.ts";
import { HostReadouts } from "#host/processProtocol.ts";

export function listenHostReadouts(read: () => typeof HostReadouts.Type) {
	function requested(message: unknown) {
		if (Predicate.hasProperty(message, "type") && message.type === "host-readouts") {
			process.send?.(read());
		}
	}
	process.on("message", requested);
	return () => process.off("message", requested);
}

export function collectHostReadouts(child: ChildProcess) {
	let completed: typeof HostReadouts.Type | undefined;
	child.on("message", (message: unknown) => {
		const decoded = Schema.decodeUnknownOption(HostReadouts)(message);
		if (Option.isSome(decoded) && decoded.value.shutdownDuration !== null) {
			completed = decoded.value;
		}
	});
	return Effect.suspend(() =>
		completed === undefined
			? receiveHostMessage(child, HostReadouts, "readout", () => child.send({ type: "host-readouts" }))
			: Effect.succeed(completed),
	);
}
