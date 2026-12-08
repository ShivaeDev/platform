import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const packageDirectory = fileURLToPath(new URL("../..", import.meta.url));
const FIXTURES = "src/test-support/compiler-fixtures";

// One tsc run checks the valid fixture and every invalid one; each story reads the diagnostics of its own file.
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
		*compileInvalid(fixture: string) {
			story.tell(`tsc checks the invalid ${fixture} fixture`);
			const diagnostics = yield* engine.diagnosticsOf(`invalid/${fixture}`);
			return diagnostics === "" ? "no diagnostics" : diagnostics;
		},
		*compileValid() {
			story.tell("tsc checks hooks that take bound commands, a custom operation, fixed payload fields, an undoable change and failure handlers");
			const diagnostics = yield* engine.diagnosticsOf("useBoundOperations");
			return diagnostics === "" ? "compiled cleanly" : diagnostics;
		},
	}),
});
