import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const packageDirectory = fileURLToPath(new URL("../..", import.meta.url));
const FIXTURES = "src/test-support/compiler-fixtures";

// One tsc run checks every fixture.
let output: string | undefined;

const diagnosticsOf = Effect.fnUntraced(function* (file: string) {
	output ??= (yield* runCommand("node_modules/.bin/tsc", ["-p", `${FIXTURES}/tsconfig.json`, "--noEmit"], { cwd: packageDirectory })).stdout;
	return output
		.split(new RegExp(`(?=^${FIXTURES}/)`, "mu"))
		.filter((message) => message.startsWith(`${FIXTURES}/${file}.ts(`))
		.join("\n");
});

export const compilerStory = storyKit({
	create: () => Effect.succeed({ diagnosticsOf }),
	layer: NodeServices.layer,
	name: "react compiler",
	stages: [],
	verbs: (engine, story) => ({
		tscSaysAbout: (fixture: string) => {
			story.tell(`tsc checks the ${fixture} fixture`);
			return engine.diagnosticsOf(fixture);
		},
	}),
});
