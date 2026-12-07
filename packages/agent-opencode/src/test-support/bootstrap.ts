import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Layer } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { opencode } from "#opencode.ts";

function started(command: string) {
	return Layer.build(opencode({ command, cwd: "/tmp" })).pipe(
		Effect.as({ outcome: "started" }),
		Effect.catchTag("BackendUnavailable", (error) =>
			Effect.succeed({ backend: error.backend, message: error.message, outcome: "backend unavailable" }),
		),
	);
}
export const bootstrap = storyKit({
	create: () =>
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const directory = yield* fs.makeTempDirectoryScoped({ prefix: "opencode-startup-" });
			return { directory, fs, missingCommand: `${directory}/opencode` };
		}),
	layer: NodeServices.layer,
	name: "OpenCode startup",
	stages: ["runtime"],
	verbs: (engine, story) => ({
		startWithoutExecutable: () => {
			story.tell("the application starts OpenCode before installing its executable");
			return started(engine.missingCommand);
		},
		startWithSilentExecutable: (complaint: string, code: number) =>
			Effect.gen(function* () {
				story.tell(`the OpenCode executable closes stdout without an address, says ${complaint} and exits with ${code}`);
				const command = `${engine.directory}/silent-opencode`;
				yield* engine.fs.writeFileString(command, `#!/bin/sh\necho ${JSON.stringify(complaint)} >&2\nexit ${code}\n`);
				yield* engine.fs.chmod(command, 0o755);
				return yield* started(command);
			}).pipe(Effect.orDie),
	}),
});
