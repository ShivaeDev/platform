import { Effect, Redacted, Schema } from "effect";
import { forkHost, type HostProcessOptions, hostResponse, receiveHostMessage, stopHost } from "#host/adapters/process.ts";
import { collectHostReadouts } from "#host/adapters/processReadouts.ts";
import { HostProcessError } from "#host/ProcessError.ts";
import { HostPrepared, HostReady, HostSignal } from "#host/processProtocol.ts";

export const hostProcess = Effect.fn("HostProcess.hostProcess")(function* <E = never, R = never>(
	options: HostProcessOptions & { readonly beforeStart?: Effect.Effect<void, E, R> },
) {
	const databaseUrl = options.databaseUrl === undefined ? undefined : Redacted.value(options.databaseUrl);
	const child = yield* Effect.acquireRelease(
		Effect.try({ catch: (cause) => new HostProcessError({ cause, operation: "launch" }), try: () => forkHost(options, databaseUrl) }),
		stopHost,
	);
	const readouts = collectHostReadouts(child);
	if (options.beforeStart !== undefined) {
		yield* receiveHostMessage(child, HostPrepared, "launch");
		yield* options.beforeStart;
	}
	const { pid, url } = yield* receiveHostMessage(
		child,
		HostReady,
		"launch",
		options.beforeStart === undefined ? undefined : () => child.kill("SIGUSR2"),
	);
	return {
		activeWork: () => readouts.pipe(Effect.map((state) => state.activeWork)),
		finalizers: () => readouts.pipe(Effect.map((state) => state.finalizers)),
		headers: (path: string) => hostResponse(url, path).pipe(Effect.map((answer) => answer.headers)),
		health: () => hostResponse(url, "/health"),
		pid,
		shutdownDuration: () => readouts.pipe(Effect.map((state) => state.shutdownDuration)),
		signal: (delivered: NodeJS.Signals) =>
			receiveHostMessage(child, HostSignal.pipe(Schema.check(Schema.makeFilter((ack) => ack.signal === delivered))), "signal", () => {
				child.kill(delivered);
			}).pipe(Effect.asVoid),
		stop: () => stopHost(child),
		url,
	};
});
