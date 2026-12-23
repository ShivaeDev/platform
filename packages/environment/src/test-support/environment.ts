import { Config, ConfigProvider, Effect, Layer, Option } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { isDeployment, ProcessConfigProvider, runtimeMode } from "#deployment.ts";
import { networkOrigin } from "#networkOrigin.ts";
import { publicOrigin } from "#publicOrigin.ts";

export const environment = storyKit({
	create: () => {
		const records: { application: Layer.Layer<never>; process: Layer.Layer<never> } = { application: Layer.empty, process: Layer.empty };
		return records;
	},
	name: "deployment check",
	stages: ["process", "application"],
	verbs: (engine, story) => ({
		networkOriginOf: (url: string | undefined) => {
			story.tell(url === undefined ? "development starts without PUBLIC_URL" : `development starts with PUBLIC_URL=${url}`);
			return networkOrigin
				.parse(ConfigProvider.fromUnknown(url === undefined ? {} : { "PUBLIC_URL": url }))
				.pipe(
					Effect.map(
						Option.match({ onNone: () => "this machine only", onSome: ({ host, hostname }) => `listens on ${hostname}, forwards for ${host}` }),
					),
				);
		},
		processReads: () => {
			story.tell("the host reads whether it is a deployment");
			return Effect.all({ deployment: isDeployment, mode: runtimeMode }).pipe(Effect.provide(engine.process));
		},
		publicOriginRead: () => {
			story.tell("the host reads its public origin");
			return Effect.gen(function* () {
				return yield* publicOrigin;
			}).pipe(
				Effect.map((read) => ({ _tag: "Read" as const, ...read })),
				Effect.catchIf(
					(error) => error instanceof Config.ConfigError,
					(error) => Effect.succeed({ _tag: "Refused" as const, message: error.message }),
				),
				Effect.provide(Layer.merge(engine.process, engine.application)),
			);
		},
	}),
});

function named(value: string | undefined) {
	return value === undefined ? "no NODE_ENV" : `NODE_ENV=${JSON.stringify(value)}`;
}

export function processNodeEnvironment(value: string | undefined) {
	return environment.trait("process", `the process starts with ${named(value)}`, (engine) => {
		engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown(value === undefined ? {} : { "NODE_ENV": value }));
	});
}

export function applicationPublicUrl(value: string | undefined) {
	return environment.trait(
		"application",
		value === undefined ? "the application sets no PUBLIC_URL" : `the application sets PUBLIC_URL=${value}`,
		(engine) => {
			engine.application = ConfigProvider.layer(ConfigProvider.fromUnknown(value === undefined ? {} : { "PUBLIC_URL": value }));
		},
	);
}
