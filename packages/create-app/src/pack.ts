// trial
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { packTemplate } from "#packTemplate.ts";

if (import.meta.main) {
	NodeRuntime.runMain(
		Effect.gen(function* () {
			const path = yield* Path.Path;
			const starter = yield* path.fromFileUrl(new URL("../../../examples/starter", import.meta.url));
			const commit = yield* commandOutput("git", ["rev-parse", "HEAD"], { cwd: starter });
			yield* packTemplate(starter, yield* path.fromFileUrl(new URL("../template.json", import.meta.url)), commit.trim());
		}).pipe(Effect.provide(NodeServices.layer)),
	);
}
