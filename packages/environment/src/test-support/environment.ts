import { ConfigProvider, Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { isDeployment, ProcessConfigProvider, runtimeMode } from "#deployment.ts";

export const environment = storyKit({
	create: () => {
		const records: { host: Record<string, string>; process: Record<string, string> } = { host: {}, process: { "NODE_ENV": "test" } };
		return records;
	},
	name: "deployment check",
	stages: ["process", "host"],
	verbs: (engine, story) => ({
		processReads: () => {
			story.tell("the host reads whether it is a deployment");
			return Effect.all({ deployment: isDeployment, mode: runtimeMode }).pipe(
				Effect.provideService(ProcessConfigProvider, ConfigProvider.fromUnknown(engine.process)),
				Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(engine.host))),
			);
		},
	}),
});

function named(value: string | undefined) {
	return value === undefined ? "no NODE_ENV" : `NODE_ENV=${JSON.stringify(value)}`;
}

export function processNodeEnvironment(value: string | undefined) {
	return environment.trait("process", `the process starts with ${named(value)}`, (engine) => {
		engine.process = value === undefined ? {} : { "NODE_ENV": value };
	});
}

export function hostNodeEnvironment(value: string) {
	return environment.trait("host", `the host's own ConfigProvider sets ${named(value)}`, (engine) => {
		engine.host = { "NODE_ENV": value };
	});
}
