import { Effect } from "effect";
import { McpClient, McpProtocol, McpSchema } from "effect/ai";
import { FetchHttpClient } from "effect/http";
import { Answer } from "#test/Answer.ts";

export const connect = Effect.fnUntraced(function* (url: string, name: string, capabilities?: McpClient.InputCapabilities) {
	return yield* McpClient.make({ capabilities, name, version: "1" }).pipe(
		Effect.provideServiceEffect(McpClient.Transport, McpClient.http({ headers: { "x-story-caller": name }, protocol: McpProtocol.v2026_07_28, url })),
		Effect.provide(FetchHttpClient.layer),
	);
});

export function tool(name: string) {
	return new McpSchema.Tool({ inputSchema: { type: "object" }, name });
}

export function call(client: McpClient.McpClient, name: string) {
	return client.callTool({ schema: Answer, tool: tool(name) }).pipe(
		Effect.map(({ text }) => text),
		Effect.catchReason("McpClientError", "ProtocolError", (reason, error) =>
			reason.code === -32_602 && reason.description === `Tool '${name}' not found`
				? Effect.succeed({ refused: "tool not found", tool: name })
				: Effect.fail(error),
		),
	);
}
