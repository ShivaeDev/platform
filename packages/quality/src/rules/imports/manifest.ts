import { posix } from "node:path";
import { Effect } from "effect";
import { builtinName } from "#adapters/builtinName.ts";
import { ambientModules } from "#imports/ambientModules.ts";
import { type ImportEdge, importGraph } from "#imports/graph.ts";
import { isTooling } from "#imports/isTooling.ts";
import { packageOf, type WorkspacePackage } from "#imports/workspace.ts";
import { type ManifestReadFailure, readPackageManifest } from "#manifestInventory.ts";
import { dependencyNames, type EntryPoint, entryPointsOf, isApplication, provider, SHIPPED_FIELDS } from "#manifests/entryPoints.ts";
import { isTestCode } from "#naming/testName.ts";
import { defineRule, type RuleInputs } from "#rule.ts";

function packageName(specifier: string): string {
	return (
		builtinName(specifier)
		?? specifier
			.split("/")
			.slice(0, specifier.startsWith("@") ? 2 : 1)
			.join("/")
	);
}

interface ManifestDependencies {
	readonly application: boolean;
	readonly development: ReadonlySet<string>;
	readonly entryPoints: readonly EntryPoint[];
	readonly private: boolean;
	readonly shipped: ReadonlySet<string>;
}

const manifestDependencies = Effect.fn("Imports.manifestDependencies")(function* (
	inputs: RuleInputs,
	{ directory }: WorkspacePackage,
	workspace: ReadonlyMap<string, string>,
): Effect.fn.Return<ManifestDependencies, ManifestReadFailure> {
	const manifest = yield* readPackageManifest(inputs.readText, posix.join(directory, "package.json"));
	return {
		application: isApplication(manifest),
		development: new Set(dependencyNames(manifest, "devDependencies")),
		entryPoints: yield* entryPointsOf(inputs, directory, manifest, workspace),
		private: manifest?.private === true,
		shipped: new Set(SHIPPED_FIELDS.flatMap((field) => dependencyNames(manifest, field))),
	};
});

function declares(policy: ManifestDependencies, target: string, development: boolean, bundled: boolean): boolean {
	const types = `@types/${target}`;
	return (
		policy.shipped.has(target)
		|| [policy.shipped, policy.development].some((names) => names.has(types))
		|| ((development || bundled) && policy.development.has(target))
		|| (policy.application && provider(policy.entryPoints, target, development, true) !== undefined)
	);
}

function undeclared(owner: WorkspacePackage, policy: ManifestDependencies, target: string, development: boolean): string {
	const missing = policy.private ? provider(policy.entryPoints, target, development, false) : undefined;
	const entryPoint =
		missing === undefined
			? ""
			: ` An application can instead add "${missing.name}" to ${missing.testOnly ? "devDependencies" : "dependencies"}, which brings it.`;
	const scope = development
		? " devDependencies are enough for this import."
		: " devDependencies are only available to tests, test support and tooling.";
	return `Imports package "${target}" without declaring it in ${posix.join(owner.directory, "package.json")}. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import.${entryPoint}${scope}`;
}

export const importsManifest = defineRule({
	check: Effect.fn("Imports.check")(function* (inputs) {
		const graph = yield* importGraph(inputs);
		const ambient = yield* ambientModules(inputs);
		const root: WorkspacePackage = { directory: ".", name: "." };
		const workspace = new Map(graph.packages.map((owner) => [owner.name, owner.directory]));
		function targetName({ specifier, to }: ImportEdge): string | undefined {
			if (to.kind === "file") {
				return packageOf(graph.packages, to.path)?.name;
			}
			const name = packageName(specifier);
			return name.includes(":") || ambient.has(specifier) ? undefined : name;
		}
		const importing = Map.groupBy(graph.edges, ({ from }) => packageOf(graph.packages, from) ?? root);
		const findings = yield* Effect.forEach(importing, ([owner, requests]) =>
			Effect.map(manifestDependencies(inputs, owner, workspace), (policy) =>
				requests.flatMap((request) => {
					const target = targetName(request);
					const development = isTestCode(request.from) || isTooling(owner.directory, request.from);
					const bundled = policy.private && target !== undefined && !workspace.has(target);
					return target === undefined || target === owner.name || declares(policy, target, development, bundled)
						? []
						: [{ file: request.from, line: request.line, message: undeclared(owner, policy, target, development), subject: target }];
				}),
			),
		);
		return findings.flat();
	}),
	description:
		"Imports of other packages follow the importing package's manifest; devDependencies are available only to tests, test support and tooling, except that a private package may bundle an external package from them, and an application also reaches the dependencies of the entry points it declares: @shivaedev/platform for any code and @shivaedev/test-story for test code.",
	id: "imports/manifest",
});
