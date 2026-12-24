import type { McpSchema } from "effect/ai";

export function toolText({ content }: McpSchema.CallToolResult) {
	return content.map((part) => (part.type === "text" ? part.text : `[${part.type}]`)).join("\n");
}
