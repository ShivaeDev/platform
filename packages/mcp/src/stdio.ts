import { Cause, Data, Effect, Layer, Logger, Runtime } from "effect";
import { McpProtocol, McpServer } from "effect/ai";

export interface StdioOptions<E, R> {
	readonly name: string;
	readonly tools: Layer.Layer<never, E, R>;
	readonly version: string;
}

// The server reports its own failure on stderr, so the marker stops `runMain` from logging it again on stdout, the JSON-RPC stream.
export class StdioServerFailed extends Data.TaggedError("StdioServerFailed")<{ readonly cause: Cause.Cause<unknown> }> {
	override readonly [Runtime.errorReported] = false;

	override get [Runtime.errorExitCode]() {
		return Runtime.getErrorExitCode(Cause.squash(this.cause));
	}

	override get message() {
		return `MCP stdio server stopped: ${Cause.pretty(this.cause)}`;
	}
}

export function mcpStdio<E, R>(options: StdioOptions<E, R>) {
	return options.tools.pipe(
		Layer.provide(
			McpServer.layerStdio({ name: options.name, protocols: [McpProtocol.v2026_07_28, McpProtocol.v2025_11_25], version: options.version }),
		),
		Layer.launch,
		Effect.catchCause((cause) =>
			Cause.hasInterruptsOnly(cause) ? Effect.interrupt : Effect.logError(cause).pipe(Effect.andThen(Effect.fail(new StdioServerFailed({ cause })))),
		),
		Effect.provideService(Logger.LogToStderr, true),
	);
}
