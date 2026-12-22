import { posix } from "node:path";
import { Effect } from "effect";
import { importGraph } from "#imports/graph.ts";
import { isTooling } from "#imports/isTooling.ts";
import { packageNameOf } from "#imports/packageName.ts";
import { packageOf } from "#imports/workspace.ts";
import { ambientModules } from "#knip/ambientModules.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import { entryPointsOf, isApplication, provider } from "#manifests/entryPoints.ts";
import { isTestCode } from "#naming/testName.ts";
import type { Findings, RuleInputs } from "#rule.ts";

function importedPackage(specifier: string) {
	return /^[.#/]/u.test(specifier) ? undefined : packageNameOf(specifier);
}

export const entryPointFindings = Effect.fn("Knip.entryPointFindings")(function* (inputs: RuleInputs, findings: Findings) {
	const graph = yield* importGraph(inputs);
	const ambient = yield* ambientModules(inputs);
	const unusedFiles = new Set(findings.filter((finding) => finding.subject?.startsWith("files:")).map((finding) => finding.file));
	const workspace = new Map(graph.packages.map(({ name, directory }) => [name, directory]));
	const directories = [".", ...graph.packages.map(({ directory }) => directory)];
	const policies = new Map(
		yield* Effect.forEach(
			directories,
			Effect.fnUntraced(function* (directory) {
				const manifest = yield* readPackageManifest(inputs.readText, posix.join(directory, "package.json"));
				return [directory, isApplication(manifest) ? yield* entryPointsOf(inputs, directory, manifest, workspace) : []] as const;
			}),
			{ concurrency: "unbounded" },
		),
	);
	function owner(path: string) {
		return packageOf(graph.packages, path)?.directory ?? ".";
	}
	function development(directory: string, path: string) {
		return isTestCode(path) || isTooling(directory, path);
	}
	return findings.filter((finding) => {
		const [kind, name] = finding.subject?.split(":") ?? [];
		if (name === undefined) {
			return true;
		}
		const directory = owner(finding.file);
		const entries = policies.get(directory) ?? [];
		if (kind === "unlisted") {
			return !ambient(name) && provider(entries, name, development(directory, finding.file), true) === undefined;
		}
		if (kind !== "dependencies" && kind !== "devDependencies") {
			return true;
		}
		return !graph.edges.some((edge) => {
			if (unusedFiles.has(edge.from)) {
				return false;
			}
			const target = importedPackage(edge.specifier);
			if (target === undefined) {
				return false;
			}
			const consumer = owner(edge.from);
			const supplied = provider(policies.get(consumer) ?? [], target, development(consumer, edge.from), true);
			return consumer === directory
				? (edge.kind === "resolve" && target === name) || supplied?.name === name
				: supplied !== undefined && workspace.get(supplied.name) === directory && target === name;
		});
	});
});
