import { type Raw, rawFor } from "@shivaedev/agent/eventData.ts";
import type { RunEvent as AgentEvent } from "@shivaedev/agent/events.ts";

type RawPayload = typeof Raw.Type;
export const rawOf = rawFor("opencode");
export function rawEvent(raw: RawPayload): AgentEvent[] {
	return [{ raw, type: "raw" }];
}
