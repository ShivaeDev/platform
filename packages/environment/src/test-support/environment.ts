import { ConfigProvider, Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { isDeployment, runtimeMode } from "#deployment.ts";

export const environment = storyKit({
	create: () => {
		const env: Record<string, string> = {};
		return { env };
	},
	name: "deployment check",
	stages: ["process"],
	verbs: (engine, story) => ({
		processReads: () => {
			story.tell("the process reads whether it is a deployment");
			return Effect.all({ deployment: isDeployment, mode: runtimeMode }).pipe(
				Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(engine.env))),
			);
		},
	}),
});

export function nodeEnvironment(value: string | undefined) {
	return environment.trait(
		"process",
		value === undefined ? "the process has no NODE_ENV" : `the process has NODE_ENV=${JSON.stringify(value)}`,
		(engine) => {
			engine.env = value === undefined ? {} : { "NODE_ENV": value };
		},
	);
}
