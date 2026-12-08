import { ConfigProvider, Effect, Layer } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { isDeployment, ProcessConfigProvider, runtimeMode } from "#deployment.ts";

export const environment = storyKit({
	create: () => {
		const records: { process: Layer.Layer<never> } = { process: Layer.empty };
		return records;
	},
	name: "deployment check",
	stages: ["process"],
	verbs: (engine, story) => ({
		processReads: () => {
			story.tell("the host reads whether it is a deployment");
			return Effect.all({ deployment: isDeployment, mode: runtimeMode }).pipe(Effect.provide(engine.process));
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
