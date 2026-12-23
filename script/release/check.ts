import { resolve } from "node:path";
import { Config, Console, Effect, Option } from "effect";
import { Argument } from "effect/cli";
import { ReleaseError } from "@shivaedev/releases/error.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { starterCatalogProblems } from "#release/starterCatalog.ts";
import { readStarterPins, starterPinProblems } from "#release/starterPins.ts";
import { starterPnpmProblems } from "#release/starterPnpm.ts";
import { starterSkillsProblems } from "#release/starterSkills.ts";
import { validateRelease } from "#release/validate.ts";

export const checkPlatform = Effect.fn("Release.checkPlatform")(function* (root: string, reference?: string) {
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

defineScript(import.meta, {
	args: { reference: Argument.String("base-ref").pipe(Argument.optional) },
	run: ({ reference }) =>
		Effect.gen(function* () {
			const configured = yield* Config.String("CHANGELOG_BASE_REF").pipe(Config.withDefault(undefined));
			yield* checkPlatform(
				resolve("."),
				Option.getOrElse(reference, () => configured),
			);
			yield* Console.log("Changesets and release notes are valid.");
		}),
});
