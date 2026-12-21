import { Cause, Console, Data, Effect, ErrorReporter, Layer, Logger, LogLevel, Runtime } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { redactingErrorReporter } from "@shivaedev/errors/redactCause.ts";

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

// Tool boundaries answer unexpected failures generically and hand the cause only to error reporters, and Effect installs none by default.
// Effect reports a client's mistake, such as a call to an unknown tool, at Info, so only Error and worse reach stderr.
const stderrReporter = redactingErrorReporter(
	ErrorReporter.make(({ error, fiber, severity }) => {
		if (LogLevel.isGreaterThanOrEqualTo(severity, "Error")) {
			fiber.getRef(Console.Console).error(`${severity.toUpperCase()} (#${fiber.id}): ${Cause.pretty(Cause.die(error))}`);
		}
	}),
);

export function mcpStdio<E, R>(options: StdioOptions<E, R>) {
	return options.tools.pipe(
		Layer.provide(
			McpServer.layerStdio({ name: options.name, protocols: [McpProtocol.v2026_07_28, McpProtocol.v2025_11_25], version: options.version }),
		),
		Layer.launch,
		Effect.catchCause((cause) =>
			Cause.hasInterruptsOnly(cause) ? Effect.interrupt : Effect.logError(cause).pipe(Effect.andThen(Effect.fail(new StdioServerFailed({ cause })))),
		),
		Effect.provide(ErrorReporter.layer([stderrReporter], { mergeWithExisting: true })),
		Effect.provideService(Logger.LogToStderr, true),
	);
}
