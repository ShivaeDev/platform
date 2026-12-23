import { Effect, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { packTemplate } from "#packTemplate.ts";

defineScript(import.meta, {
	run: () =>
		Effect.gen(function* () {
			const path = yield* Path.Path;
			const starter = yield* path.fromFileUrl(new URL("../../../examples/starter", import.meta.url));
			const commit = yield* commandOutput("git", ["rev-parse", "HEAD"], { cwd: starter });
			yield* packTemplate(starter, yield* path.fromFileUrl(new URL("../template.json", import.meta.url)), commit.trim());
		}),
});
