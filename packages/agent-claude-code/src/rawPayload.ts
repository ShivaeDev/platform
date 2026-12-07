import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { rawFor } from "@shivaedev/agent/eventData.ts";
import type { RawPayload } from "#protocol.ts";
export const claudeRaw = rawFor("claude");
export function rawOf(message: SDKMessage): RawPayload {
	const subtype = "subtype" in message && typeof message.subtype === "string" ? `/${message.subtype}` : "";
	return claudeRaw(`${message.type}${subtype}`, message);
}
