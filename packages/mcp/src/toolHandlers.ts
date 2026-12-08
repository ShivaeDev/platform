import { Effect, type Layer, Schema } from "effect";
import { McpSchema, type Tool, type Toolkit } from "effect/ai";
import { rpcBoundary } from "@shivaedev/errors/boundary.ts";
import { InternalServerError } from "@shivaedev/errors/taxonomy.ts";

type Handlers<TTools extends Record<string, Tool.Any>> = Toolkit.HandlersFrom<TTools>;

// A handler may fail with anything, as an RPC handler may: the boundary turns what its tool does not declare into the declared answer or the application's wording.
export type BoundedHandlers<TTools extends Record<string, Tool.Any>> = {
	readonly [TName in keyof Handlers<TTools>]: (
		...args: Parameters<Handlers<TTools>[TName]>
	) => Effect.Effect<Effect.Success<ReturnType<Handlers<TTools>[TName]>>, unknown, Effect.Services<ReturnType<Handlers<TTools>[TName]>>>;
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
