import { join } from "node:path";
import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Console, Effect, FileSystem } from "effect";
import { ReleaseError } from "@shivaedev/releases/error.ts";
import { starterCatalogProblems } from "#release/starterCatalog.ts";
import { readStarterPins, starterPinProblems } from "#release/starterPins.ts";
import { starterPnpmProblems } from "#release/starterPnpm.ts";
import { starterSkillsProblems } from "#release/starterSkills.ts";
import { validateRelease } from "#release/validate.ts";

export const checkPlatform = Effect.fn("Release.checkPlatform")(function* (root: string, reference?: string) {
	const fs = yield* FileSystem.FileSystem;
	for (const name of yield* fs.readDirectory(join(root, "packages"))) {
		const directory = join(root, "packages", name, "changes");
		if (!(yield* fs.exists(directory))) {
			continue;
		}
		for (const fragment of yield* fs.readDirectory(directory)) {
			if (fragment.endsWith(".md")) {
				return yield* new ReleaseError({
					message: `Move packages/${name}/changes/${fragment} to .changeset/<short-name>.md with package names and explicit bumps in YAML frontmatter.`,
				});
			}
		}
	}
	const pins = yield* readStarterPins(root);
	const plan = yield* validateRelease(root, pins, reference);
	const problems = [
		...(yield* starterPinProblems(root, pins)),
		...(yield* starterPnpmProblems(root)),
		...(yield* starterCatalogProblems(root)),
		...(yield* starterSkillsProblems(root)),
	];
	if (problems.length > 0) {
		return yield* new ReleaseError({
			message: `The starter differs from the workspace. Align each line by hand, or run pnpm releases apply to prepare a release:\n${problems.join("\n")}`,
		});
	}
	return plan;
});

if (import.meta.main) {
	NodeRuntime.runMain(
		Effect.gen(function* () {
			const reference = yield* Config.String("CHANGELOG_BASE_REF").pipe(Config.withDefault(undefined));
			yield* checkPlatform(process.cwd(), process.argv[2] ?? reference);
			yield* Console.log("Changesets and release notes are valid.");
		}).pipe(
			Effect.tapError((error) => Console.error(error.message)),
			Effect.provide(NodeServices.layer),
		),
		{ disableErrorReporting: true },
	);
}
