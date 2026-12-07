import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { Answer } from "#test/Answer.ts";

const Greetings = Toolkit.make(Tool.make("greeting", { success: Answer }), Tool.make("plainGreeting", { success: Schema.String }));

export const greetings = McpServer.toolkit(Greetings).pipe(
	Layer.provide(Greetings.toLayer({ greeting: () => Effect.succeed({ text: "hello" }), plainGreeting: () => Effect.succeed("hello") })),
);
