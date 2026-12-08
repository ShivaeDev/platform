import { Effect, type Layer, Schema } from "effect";
import { McpSchema, type Tool, type Toolkit } from "effect/ai";
import { rpcBoundary } from "@shivaedev/errors/boundary.ts";
import { InternalServerError, type ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";

type Handlers<TTools extends Record<string, Tool.Any>> = Toolkit.HandlersFrom<TTools>;

type Declares<TTool> = [ServiceUnavailable] extends [Tool.Failure<TTool>]
	? [InternalServerError] extends [Tool.Failure<TTool>]
		? true
		: false
	: false;

type Bounded<THandler extends (...args: never) => Effect.Effect<unknown, unknown, unknown>> = (
	...args: Parameters<THandler>
) => Effect.Effect<Effect.Success<ReturnType<THandler>>, unknown, Effect.Services<ReturnType<THandler>>>;

// A handler may fail with anything, as an RPC handler may, because the boundary answers with what its tool declares; a tool that does not declare both outages loses the application's wording, so it does not compile.
export type BoundedHandlers<TTools extends Record<string, Tool.Any>> = {
	readonly [TName in keyof Handlers<TTools>]: TName extends keyof TTools
		? Declares<TTools[TName]> extends true
			? Bounded<Handlers<TTools>[TName]>
			: "Add ServiceUnavailable and InternalServerError to this tool's failure schema"
		: never;
};

type AnyHandler = (params: unknown, context: unknown) => Effect.Effect<unknown, unknown, unknown>;

// Effect's McpServer words an undeclared failure with its own fixed text before the application sees it, so the boundary wraps each handler, as contract wraps each RPC handler.
function bounded(tool: Tool.Any, handler: AnyHandler): AnyHandler {
	const boundary = rpcBoundary(Schema.Union([tool.failureSchema, McpSchema.InvalidParams]), {
		unexpected: (message) => new InternalServerError({ message }),
	});
	return (params, context) => boundary(Effect.suspend(() => handler(params, context)));
}

export function toolHandlers<TTools extends Record<string, Tool.Any>>(
	toolkit: Toolkit.Toolkit<TTools>,
	handlers: BoundedHandlers<TTools>,
): Layer.Layer<Tool.HandlersFor<TTools>>;
export function toolHandlers(toolkit: Toolkit.Toolkit<Record<string, Tool.Any>>, handlers: Readonly<Record<string, AnyHandler>>) {
	const wrapped: Record<string, AnyHandler> = {};
	for (const [name, handler] of Object.entries(handlers)) {
		const tool = toolkit.tools[name];
		wrapped[name] = tool === undefined ? handler : bounded(tool, handler);
	}
	return toolkit.toLayer(wrapped);
}
