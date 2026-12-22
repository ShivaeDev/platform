import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const cwd = fileURLToPath(new URL("../..", import.meta.url));

export const serviceCompiler = storyKit({
	create: () => ({ output: "nothing compiled yet" }),
	inspect: ({ output }) => output,
	layer: NodeServices.layer,
	name: "service definition compiler",
	stages: [],
	verbs: (state, story) => ({
		compile: () => {
			story.tell("the compiler checks every definition in test-support/fixtures in one run");
			return Effect.map(
				runCommand(join(cwd, "node_modules", ".bin", "tsc"), ["-p", "src/test-support/fixtures", "--pretty", "false"], { cwd }),
				({ stderr, stdout }) => {
					state.output = `${stdout}${stderr}`;
				},
			);
		},
		says: (fixture: string) =>
			Effect.sync(() =>
				state.output
					.split(/\n(?=\S)/u)
					.filter((error) => error.startsWith(`src/test-support/fixtures/${fixture}.ts(`))
					.join("\n"),
			),
	}),
});
