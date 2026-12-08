import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { causeWords } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { close, start } from "#test/app-host/lifecycle.ts";
import { requests } from "#test/app-host/requests.ts";
import { emptyHost } from "#test/app-host/state.ts";
import { wireAnswers } from "#test/app-host/wireAnswers.ts";
import { configuredHost, PublicConfig } from "#test/public-config/fixture.ts";

export const configuration = storyKit({
	after: { configured: start },
	clock: "test",
	*create() {
		const state = yield* emptyHost;
		yield* Effect.addFinalizer(() => close(state).pipe(Effect.orDie));
		return state;
	},
	inspect: (state) => ({ address: state.address, bootFailure: state.bootFailure, lookups: state.lookups }),
	name: "public client configuration",
	stages: ["configured", "listening"],
	verbs: (state, story) => ({
		readPublicConfiguration: () => {
			story.tell("a native HTTP RPC client reads the public configuration without a session");
			return RpcClient.make(PublicConfig).pipe(
				Effect.flatMap((client) => client["platform.publicConfig.get"]()),
				Effect.provide(
					RpcClient.layerProtocolHttp({ url: `${state.url}/rpc` }).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson])),
				),
				Effect.scoped,
			);
		},
		requestPublicConfiguration: () => requests(state, story.tell).callRpc("platform.publicConfig.get", null),
		sessionLookups: () => Effect.sync(() => [...state.lookups]),
		startup: () => Effect.sync(() => (state.bootFailure === undefined ? "listening" : causeWords(state.bootFailure))),
		wireAnswers: () => Effect.sync(() => wireAnswers(state.response?.body ?? "")),
	}),
});

export function serverConfiguration(env: Record<string, string>, options: { path?: string | undefined; startupFails?: boolean } = {}) {
	return configuration.trait("configured", "the host exposes only its declared public schema", (state) => {
		Object.assign(state.env, env);
		state.expectBootFailure = options.startupFails ?? false;
		state.build = () => configuredHost(state, options.path);
	});
}
