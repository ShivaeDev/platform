import { Effect, Layer, Schema, Stream } from "effect";
import { AgUiServer, LanguageModel, type Response, Tool, Toolkit } from "effect/ai";
import { HttpRouter } from "effect/http";
import { agentRoute } from "@shivaedev/http/server/agentRoute.ts";
import { SessionUser } from "#identity.ts";
import { httpRoute } from "#server/httpRoute.ts";

const HelperTools = Toolkit.make(Tool.make("whoAsks", { dependencies: [SessionUser], success: Schema.String }));

const FINISH: Response.StreamPartEncoded = {
	reason: "tool-calls",
	response: undefined,
	type: "finish",
	usage: {
		inputTokens: { cacheRead: undefined, cacheWrite: undefined, total: 1, uncached: 1 },
		outputTokens: { reasoning: undefined, text: 1, total: 1 },
	},
};

// An agent whose model looks up who asks, and says no more.
export const helper = httpRoute("POST", "/helper", "signedIn", agentRoute(AgUiServer.agent({ maxSteps: 1, toolkit: HelperTools }))).pipe(
	HttpRouter.provideRequest(
		Layer.merge(
			HelperTools.toLayer({ whoAsks: () => Effect.map(SessionUser, ({ id }) => id) }),
			Layer.effect(
				LanguageModel.LanguageModel,
				LanguageModel.make({
					generateText: () => Effect.die("The helper streams"),
					streamText: () => Stream.make<Response.StreamPartEncoded[]>({ id: "1", name: "whoAsks", params: {}, type: "tool-call" }, FINISH),
				}),
			),
		),
	),
);
