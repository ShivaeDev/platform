import { Effect, Schema } from "effect";
import { type McpClient, McpClientError, McpSchema } from "effect/ai";

function textOf(result: McpSchema.CallToolResult) {
	return result.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
}

function failed(reason: McpClientError.McpClientErrorReason) {
	return new McpClientError.McpClientError({ reason });
}

// A tool whose success is a string answers with one text block and no structuredContent, so the client's own schema decoding cannot read it.
export function toolAnswer<TSchema extends Schema.Top>(
	client: McpClient.McpClient,
	name: string,
	schema: TSchema,
	args?: Readonly<Record<string, unknown>>,
) {
	const decode = Schema.decodeUnknownEffect(schema);
	const tool = new McpSchema.Tool({ inputSchema: { type: "object" }, name });
	return client.callTool({ ...(args === undefined ? {} : { arguments: args }), tool }).pipe(
		Effect.filterOrFail(
			(result) => result.isError !== true,
			(result) => failed(new McpClientError.ToolError({ result })),
		),
		Effect.flatMap((result) => decode(result.structuredContent ?? textOf(result))),
		Effect.mapError((error) =>
			McpClientError.isMcpClientError(error)
				? error
				: failed(new McpClientError.ValidationError({ cause: error, description: "MCP structured result validation failed" })),
		),
	);
}
