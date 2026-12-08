import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import type { Audience } from "#routes.ts";
import { Answer } from "#test/Answer.ts";
import { Outage } from "#test/Outage.ts";
import { Access } from "#test/tools.ts";
import { toolHandlers } from "#toolHandlers.ts";

export type Registration = "prompt" | "resource" | "resource template" | "tool";

export function search(answer: string) {
	const Search = Toolkit.make(Tool.make("search", { failure: Outage, success: Answer }));
	return McpServer.toolkit(Search).pipe(Layer.provide(toolHandlers(Search, { search: () => Effect.succeed({ text: answer }) })));
}

const REGISTRATIONS: Record<Registration, (answer: string) => Layer.Layer<never, never, McpServer.McpServer>> = {
	prompt: (answer) => McpServer.prompt({ content: () => Effect.succeed(answer), name: "summary" }),
	resource: (answer) => McpServer.resource({ content: Effect.succeed(answer), name: "handbook", uri: "story://handbook" }),
	"resource template": (answer) => McpServer.resource`story://notes/${Schema.String}`({ content: () => Effect.succeed(answer), name: "notes" }),
	tool: search,
};

// Each audience builds its own Layer, so the two registrations of one name meet in the endpoint's registry rather than being memoized into one.
export function audiencesSharing(registration: Registration): readonly Audience<never, McpServer.McpServer>[] {
	return [{ tools: REGISTRATIONS[registration]("everyone") }, { permission: Access.any, tools: REGISTRATIONS[registration]("admins") }];
}
