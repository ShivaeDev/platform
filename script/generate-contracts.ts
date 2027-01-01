import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Console, Effect, Path } from "effect";
import { Compiler } from "@shivaedev/build/compiler/service.ts";
import { generate } from "@shivaedev/build/generate.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { packageFolders } from "#ci/adapters/packageFolders.ts";

// Starting Node and the compiler takes longer than generating, so one process generates for every package. The examples come last:
// an install runs the starter's own script beside this one, which has then left nothing to do.
defineScript(import.meta, {
	run: () =>
		Effect.gen(function* () {
			const path = yield* Path.Path;
			const generated = packageFolders(path.resolve())
				.filter(({ manifest }) => manifest.scripts?.generate === "shivaedev-build generate")
				.toReversed();
			yield* Effect.forEach(
				generated,
				({ directory, manifest }) =>
					generate(directory, { check: false }).pipe(
						Effect.tapErrorTag("GenerateFailed", ({ problems }) =>
							Effect.forEach(problems, (problem) => Console.error(`${manifest.name}: ${problem}`)),
						),
					),
				{ discard: true },
			);
		}).pipe(Effect.provide([Compiler.layer, NodeCrypto.layer])),
});
