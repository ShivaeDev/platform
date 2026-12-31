import { Effect } from "effect";
import { manifestFiles, readPackageManifest } from "#manifestInventory.ts";
import { DEPENDENCY_FIELDS, dependencyNames, isApplication } from "#manifests/entryPoints.ts";
import { REPLACED_PACKAGES } from "#manifests/replacedPackages.ts";
import type { PackageManifest } from "#PackageManifest.ts";
import { defineRule, type Finding } from "#rule.ts";

function replacedIn(file: string, manifest: PackageManifest): readonly Finding[] {
	return DEPENDENCY_FIELDS.flatMap((field) =>
		dependencyNames(manifest, field).flatMap((name) => {
			const instead = REPLACED_PACKAGES.get(name);
			return instead === undefined
				? []
				: [{ file, message: `Lists "${name}", but Platform already does its job. ${instead} Then remove "${name}" from ${field}.`, subject: name }];
		}),
	);
}

export const manifestsReplacedPackages = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const findings = yield* Effect.forEach(manifestFiles(inputs), (path) =>
				Effect.map(readPackageManifest(inputs.readText, path), (manifest) =>
					manifest !== undefined && isApplication(manifest) ? replacedIn(path, manifest) : [],
				),
			);
			return findings.flat();
		}),
	description:
		"An application on Platform has one way for each job, so it installs no second library for state, forms, HTTP, validation, storage, sign-in, jobs, mail, logs or tests.",
	id: "manifests/replaced-packages",
});
