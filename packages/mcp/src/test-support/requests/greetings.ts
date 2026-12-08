import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { Answer } from "#test/Answer.ts";
import { Outage } from "#test/Outage.ts";
import { toolHandlers } from "#toolHandlers.ts";

const Greetings = Toolkit.make(
	Tool.make("greeting", { failure: Outage, success: Answer }),
	Tool.make("plainGreeting", { failure: Outage, success: Schema.String }),
);

export const greetings = McpServer.toolkit(Greetings).pipe(
	Layer.provide(toolHandlers(Greetings, { greeting: () => Effect.succeed({ text: "hello" }), plainGreeting: () => Effect.succeed("hello") })),
);
