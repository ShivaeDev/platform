import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Cause, Exit, Layer, Runtime } from "effect";

// A platform stops a process with a signal, and an exit code other than 0 would count that normal stop as a crash.
export const hostTeardown: Runtime.Teardown = (exit, onExit) => {
	if (Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause)) {
		onExit(0);
	} else {
		Runtime.defaultTeardown(exit, onExit);
	}
};

export function start<A, E>(host: Layer.Layer<A, E>): void {
	NodeRuntime.runMain(Layer.launch(host), { teardown: hostTeardown });
}
