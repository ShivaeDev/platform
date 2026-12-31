import { Effect, Layer, Stream } from "effect";
import { AgUiServer, LanguageModel, type Response as Said } from "effect/ai";
import { HttpRouter, HttpServer } from "effect/http";
import { Refused, ServerTools } from "#test/agent/tools.ts";

export type Round = readonly Said.StreamPartEncoded[];

const USAGE = {
	inputTokens: { cacheRead: undefined, cacheWrite: undefined, total: 10, uncached: 10 },
	outputTokens: { reasoning: undefined, text: 5, total: 5 },
};

// The same id for every text and every call, as a provider does that numbers the blocks of each answer from 0.
export function says(...words: readonly string[]): Round {
	return [{ id: "0", type: "text-start" }, ...words.map((delta) => ({ delta, id: "0", type: "text-delta" }) as const), { id: "0", type: "text-end" }];
}

export function calls(name: string, params: unknown): Round {
	return [{ id: "call_0", name, params, type: "tool-call" }];
}

const Tools = ServerTools.toLayer({
	codeOf: () => Effect.succeed("4711"),
	findNotes: ({ about }) => (about === "Bob" ? new Refused({ message: "These notes are not yours." }) : Effect.succeed([`Packing for ${about}`])),
});

// An agent as an app serves it, with a model that says one round after the other. Nothing between the page and it is made up.
export function servedAda(rounds: readonly Round[]) {
	const asked: string[] = [];
	const along: unknown[] = [];
	const Model = Layer.effect(
		LanguageModel.LanguageModel,
		LanguageModel.make({
			generateText: () => Effect.die("The agent streams"),
			streamText: ({ prompt }) => {
				const round = rounds[asked.push(JSON.stringify(prompt)) - 1] ?? [];
				const reason = round.some(({ type }) => type === "tool-call") ? "tool-calls" : "stop";
				return Stream.fromIterable<Said.StreamPartEncoded>([...round, { reason, response: undefined, type: "finish", usage: USAGE }]);
			},
		}),
	);
	const agent = AgUiServer.agent({ maxSteps: 4, toolkit: ServerTools });
	const Route = AgUiServer.layerHttp({
		agent: {
			run: (input) => {
				along.push(input.forwardedProps);
				return agent.run(input);
			},
		},
		path: "/api/ada",
	}).pipe(Layer.provide([Model, Tools]), Layer.provide(HttpServer.layerServices));
	const { dispose, handler } = HttpRouter.toWebHandler(Route, { disableLogger: true });
	const fetch: typeof globalThis.fetch = (input, init) => handler(new Request(new URL(String(input), "http://app.test"), init));
	return { along, asked, dispose, fetch };
}
