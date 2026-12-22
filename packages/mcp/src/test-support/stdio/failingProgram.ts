import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Config, Effect, Layer } from "effect";
import { mcpStdio } from "#stdio.ts";

mcpStdio({
	name: "Failing program",
	tools: Layer.effectDiscard(Effect.logInfo("reading settings").pipe(Effect.andThen(Config.String("MCP_STORY_MISSING_SETTING")))),
	version: "1",
}).pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain);
