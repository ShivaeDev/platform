import { Effect, Layer, Schema } from "effect";
import { McpSchema, McpServer, type Tool, type Toolkit } from "effect/ai";
import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts";
import type { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";

type Handlers<TTools extends Record<string, Tool.Any>> = Toolkit.HandlersFrom<TTools>;

type Declares<TTool> = [ServiceUnavailable] extends [Tool.Failure<TTool>]
	? [InternalServerError] extends [Tool.Failure<TTool>]
		? true
		: false
	: false;

type Bounded<THandler extends (...args: never) => Effect.Effect<unknown, unknown, unknown>> = (
	...args: Parameters<THandler>
) => Effect.Effect<Effect.Success<ReturnType<THandler>>, unknown, unknown>;

// A handler may fail with anything and use any service, as an RPC handler may. The boundary answers with what its tool declares; a tool that does not declare both outages loses the application's wording, so it does not compile.
type ToolHandlers<TTools extends Record<string, Tool.Any>> = {
	readonly [TName in keyof Handlers<TTools>]: TName extends keyof TTools
		? Declares<TTools[TName]> extends true
			? Bounded<Handlers<TTools>[TName]>
			: "Add ServiceUnavailable and InternalServerError to this tool's failure schema"
		: never;
};

type ServicesOf<THandlers> = THandlers[keyof THandlers] extends (...args: never) => infer TEffect ? Effect.Services<TEffect> : never;

type AnyHandler = (params: unknown, context: unknown) => Effect.Effect<unknown, unknown, unknown>;

// Effect's McpServer words an undeclared failure with its own fixed text before the application sees it, so the host's boundary wraps each handler, as the host wraps each RPC handler.
function bounded(tool: Tool.Any, handler: AnyHandler): AnyHandler {
	const boundary = rpcBoundary(Schema.Union([tool.failureSchema, McpSchema.InvalidParams]));
	return (params, context) => boundary(Effect.suspend(() => handler(params, context)));
}

export function mcpTools<TTools extends Record<string, Tool.Any>, THandlers extends ToolHandlers<TTools>>(
	toolkit: Toolkit.Toolkit<TTools>,
	handlers: THandlers,
): Layer.Layer<
	never,
	never,
	Exclude<McpServer.ToolkitRequirements<TTools>, Tool.HandlersFor<TTools>> | McpServer.ToolSourceRequirements<ServicesOf<THandlers>>
>;
export function mcpTools(toolkit: Toolkit.Toolkit<Record<string, Tool.Any>>, handlers: Readonly<Record<string, AnyHandler>>) {
	const wrapped: Record<string, AnyHandler> = {};
	for (const [name, handler] of Object.entries(handlers)) {
		const tool = toolkit.tools[name];
		wrapped[name] = tool === undefined ? handler : bounded(tool, handler);
	}
	return McpServer.toolkit(toolkit).pipe(Layer.provide(toolkit.toLayer(wrapped)));
}
