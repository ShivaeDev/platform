import { posix } from "node:path";
import { Effect } from "effect";
import { builtinName } from "#adapters/builtinName.ts";
import { ambientModules } from "#imports/ambientModules.ts";
import { type ImportEdge, type ImportGraph, importGraph } from "#imports/graph.ts";
import { isTooling } from "#imports/isTooling.ts";
import { packageOf, type WorkspacePackage } from "#imports/workspace.ts";
import { type ManifestReadFailure, readPackageManifest } from "#manifestInventory.ts";
import { dependencyNames, type EntryPoint, entryPointsOf, isApplication, provider, SHIPPED_FIELDS } from "#manifests/entryPoints.ts";
import { developmentCode } from "#naming/developmentCode.ts";
import { testCode } from "#naming/testCode.ts";
import { defineRule, type RuleInputs } from "#rule.ts";
import { bundleInputs } from "#rules/imports/bundleInputs.ts";

const QUERY = /\?.*$/u;

function packageName(specifier: string): string {
	const bare = specifier.replace(QUERY, "");
	return (
		builtinName(bare)
		?? bare
			.split("/")
			.slice(0, bare.startsWith("@") ? 2 : 1)
			.join("/")
	);
}

interface ManifestDependencies {
	readonly application: boolean;
	readonly development: ReadonlySet<string>;
	readonly entryPoints: readonly EntryPoint[];
	readonly private: boolean;
	readonly privateFiles: ReadonlySet<string>;
	readonly runtime: ReadonlySet<string>;
	readonly shipped: ReadonlySet<string>;
}

const manifestDependencies = Effect.fn("Imports.manifestDependencies")(function* (
	inputs: RuleInputs,
	owner: WorkspacePackage,
	graph: ImportGraph,
	workspace: ReadonlyMap<string, string>,
	isTestCode: (path: string) => boolean,
): Effect.fn.Return<ManifestDependencies, ManifestReadFailure> {
	const path = posix.join(owner.directory, "package.json");
	const manifest = yield* readPackageManifest(inputs.readText, path);
	if (manifest === undefined) {
		return yield* Effect.die(new Error("the manifest is missing"));
	}
	return {
		...bundleInputs(graph, owner, manifest, (candidate) => developmentFile(owner, candidate, isTestCode)),
		application: isApplication(manifest),
		development: new Set(dependencyNames(manifest, "devDependencies")),
		entryPoints: yield* entryPointsOf(inputs, owner.directory, manifest, workspace),
		private: manifest.private === true,
		shipped: new Set(SHIPPED_FIELDS.flatMap((field) => dependencyNames(manifest, field))),
	};
});

function developmentFile(owner: WorkspacePackage, path: string, isTestCode: (path: string) => boolean): boolean {
	return isTestCode(path) || isTooling(owner.directory, path);
}

function developmentImport(
	policy: ManifestDependencies | undefined,
	owner: WorkspacePackage,
	path: string,
	runtime: ReadonlySet<string>,
	isTestCode: (path: string) => boolean,
) {
	if (runtime.has(path)) {
		return false;
	}
	return developmentFile(owner, path, isTestCode) || policy?.privateFiles.has(path);
}

function declares(policy: ManifestDependencies, target: string, development: boolean, bundled: boolean): boolean {
	const types = `@types/${target.replace(/^@/u, "").replace("/", "__")}`;
	return (
		policy.shipped.has(target)
		|| policy.shipped.has(types)
		|| policy.development.has(types)
		|| ((development || bundled) && policy.development.has(target))
		|| (policy.application && provider(policy.entryPoints, target, development, true) !== undefined)
	);
}

function undeclared(owner: WorkspacePackage, policy: ManifestDependencies | undefined, target: string, development: boolean): string {
	const missing = policy?.private === true ? provider(policy.entryPoints, target, development, false) : undefined;
	const entryPoint =
		missing === undefined
			? ""
			: ` An application can instead add "${missing.name}" to ${missing.testOnly ? "devDependencies" : "dependencies"}, which brings it.`;
	const scope = development
		? " devDependencies are enough for this import."
		: " devDependencies are only available to tests, test support, tooling and export-blocked bundle inputs unreachable from runtime code.";
	return `Imports package "${target}" without declaring it in ${posix.join(owner.directory, "package.json")}. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import.${entryPoint}${scope}`;
}

export const importsManifest = defineRule({
	check: Effect.fn("Imports.check")(function* (inputs) {
		const graph = yield* importGraph(inputs);
		const ambient = yield* ambientModules(inputs);
		const testFile = yield* testCode(inputs);
		const tooling = yield* developmentCode(inputs);
		function isTestCode(path: string) {
			return testFile(path) || tooling(path);
		}
		const root: WorkspacePackage | undefined =
			(yield* readPackageManifest(inputs.readText, "package.json")) === undefined ? undefined : { directory: ".", name: "." };
		const owners = [...graph.packages, ...(root === undefined ? [] : [root])];
		const workspace = new Map(graph.packages.map((owner) => [owner.name, owner.directory]));
		const policies = new Map(
			yield* Effect.forEach(
				owners,
				(owner) =>
					Effect.map(
						manifestDependencies(inputs, owner, graph, workspace, isTestCode),
						(policy): readonly [WorkspacePackage, ManifestDependencies] => [owner, policy],
					),
				{ concurrency: "unbounded" },
			),
		);
		const runtime = new Set([...policies.values()].flatMap((policy) => [...policy.runtime]));
		function targetName({ specifier, to }: ImportEdge): string | undefined {
			if (to.kind === "file") {
				return packageOf(graph.packages, to.path)?.name;
			}
			const name = packageName(specifier);
			return /^#|:/u.test(name) || ambient(specifier) ? undefined : name;
		}
		return graph.edges.flatMap((request) => {
			const owner = packageOf(graph.packages, request.from) ?? root;
			const target = targetName(request);
			if (owner === undefined || target === undefined || owner.name === target) {
				return [];
			}
			const policy = policies.get(owner);
			const bundled = policy?.private === true && !workspace.has(target);
			const development = developmentImport(policy, owner, request.from, runtime, isTestCode) === true;
			if (policy !== undefined && declares(policy, target, development, bundled)) {
				return [];
			}
			return [{ file: request.from, line: request.line, message: undeclared(owner, policy, target, development), subject: target }];
		});
	}),
	description:
		"Imports of other packages follow the importing package's manifest; devDependencies are available only outside runtime code, including export-blocked bundle inputs, except that a private package may bundle an external package from them, and an application also reaches the dependencies of the entry points it declares: @shivaedev/platform for any code and @shivaedev/test-story for test code.",
	id: "imports/manifest",
});
