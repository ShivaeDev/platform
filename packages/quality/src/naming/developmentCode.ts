import { Effect, Path } from "effect";
import { isTooling } from "#imports/isTooling.ts";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import type { RuleInputs } from "#rule.ts";
import { scriptPaths } from "#scriptPaths.ts";

// The file that starts an application for development lives beside its server, and only a script that no other shares marks it.
function startedForDevelopment(directory: string, { dev = "", ...others }: Readonly<Record<string, string>>): readonly string[] {
	const shared = new Set(scriptPaths(directory, others));
	return scriptPaths(directory, { dev }).filter((path) => !shared.has(path));
}

export const developmentCode = Effect.fn("Naming.developmentCode")(function* (inputs: RuleInputs) {
	const posix = yield* Path.Path.pipe(Effect.provide(Path.layer));
	const packages = yield* workspacePackages(inputs);
	const manifests = yield* Effect.forEach([".", ...packages.map((owner) => owner.directory)], (directory) =>
		Effect.map(readPackageManifest(inputs.readText, posix.join(directory, "package.json")), (manifest) => ({
			directory,
			scripts: manifest?.scripts ?? {},
		})),
	);
	const scripted = new Set(manifests.flatMap(({ directory, scripts }) => scriptPaths(directory, scripts)));
	const development = new Set(manifests.flatMap(({ directory, scripts }) => startedForDevelopment(directory, scripts)));
	return (path: string) => {
		const directory = packageOf(packages, path)?.directory ?? ".";
		return isTooling(directory, path) || development.has(path) || (!posix.relative(directory, path).includes("/") && scripted.has(path));
	};
});
