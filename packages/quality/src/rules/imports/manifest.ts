import { posix } from "node:path";
import { Effect } from "effect";
import { ambientModules } from "#imports/ambientModules.ts";
import { type ImportEdge, importGraph } from "#imports/graph.ts";
import { isTooling } from "#imports/isTooling.ts";
import { packageNameOf } from "#imports/packageName.ts";
import { packageOf, type WorkspacePackage } from "#imports/workspace.ts";
import { type ManifestReadFailure, readPackageManifest } from "#manifestInventory.ts";
import { companionsOf } from "#manifests/companionDependencies.ts";
import { dependencyNames, type EntryPoint, entryPointsOf, isApplication, provider, SHIPPED_FIELDS } from "#manifests/entryPoints.ts";
import { isTestCode } from "#naming/testName.ts";
import { defineRule, type RuleInputs } from "#rule.ts";

// A builtin such as node:path, a virtual module and an alias of the package itself.
const NO_PACKAGE = /^#|:/u;

interface ManifestDependencies {
	readonly application: boolean;
	readonly development: ReadonlySet<string>;
	readonly entryPoints: readonly EntryPoint[];
	readonly private: boolean;
	readonly shipped: ReadonlySet<string>;
	readonly typed: ReadonlySet<string>;
}

const manifestDependencies = Effect.fn("Imports.manifestDependencies")(function* (
	inputs: RuleInputs,
	{ directory }: WorkspacePackage,
	workspace: ReadonlyMap<string, string>,
): Effect.fn.Return<ManifestDependencies, ManifestReadFailure> {
	const manifest = yield* readPackageManifest(inputs.readText, posix.join(directory, "package.json"));
	const development = dependencyNames(manifest, "devDependencies");
	const shipped = SHIPPED_FIELDS.flatMap((field) => dependencyNames(manifest, field));
	return {
		application: isApplication(manifest),
		development: new Set(development),
		entryPoints: yield* entryPointsOf(inputs, directory, manifest, workspace),
		private: manifest?.private === true,
		shipped: new Set(shipped),
		typed: new Set([...development, ...shipped].filter((name) => name.startsWith("@types/")).map(packageNameOf)),
	};
});

function declares(policy: ManifestDependencies, target: string, development: boolean, bundled: boolean): boolean {
	return (
		policy.shipped.has(target)
		|| policy.typed.has(target)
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

// A module of ours may need a package that it does not import itself, or only where a browser lacks something. Nothing else says so.
const missingCompanions = Effect.fn("Imports.missingCompanions")(function* (
	inputs: RuleInputs,
	owner: WorkspacePackage,
	{ development, shipped }: ManifestDependencies,
	requests: readonly ImportEdge[],
	workspace: ReadonlyMap<string, string>,
) {
	const used = requests.filter(({ from, type }) => !(type || isTestCode(from)));
	const findings = yield* Effect.forEach(used, ({ from, line, specifier }) =>
		Effect.map(companionsOf(inputs, owner.directory, specifier, workspace), (companions) =>
			companions
				.filter((name) => !(shipped.has(name) || development.has(name)))
				.map((name) => ({ file: from, line, message: `Needs "${name}" beside it: pnpm add ${name}`, subject: name })),
		),
	);
	return findings.flat();
});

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
			const name = packageNameOf(to.specifier);
			return NO_PACKAGE.test(name) || ambient.has(specifier) ? undefined : name;
		}
		const importing = Map.groupBy(graph.edges, ({ from }) => packageOf(graph.packages, from) ?? root);
		const findings = yield* Effect.forEach(
			importing,
			Effect.fnUntraced(function* ([owner, requests]) {
				const policy = yield* manifestDependencies(inputs, owner, workspace);
				const undeclaredImports = requests.flatMap((request) => {
					const target = targetName(request);
					const development = isTestCode(request.from) || isTooling(owner.directory, request.from);
					const bundled = policy.private && target !== undefined && !workspace.has(target);
					return target === undefined || target === owner.name || declares(policy, target, development, bundled)
						? []
						: [{ file: request.from, line: request.line, message: undeclared(owner, policy, target, development), subject: target }];
				});
				const alone = policy.application ? yield* missingCompanions(inputs, owner, policy, requests, workspace) : [];
				return [...undeclaredImports, ...alone];
			}),
		);
		return findings.flat();
	}),
	description:
		"Imports of other packages follow the importing package's manifest; devDependencies are for tests, test support and tooling.\n\ndevDependencies are available only to tests, test support and tooling, except that a private package may bundle an external package from them, and an application also reaches the dependencies of the entry points it declares: @shivaedev/platform for any code and @shivaedev/test-story for test code. A module of ours that works only with a package of the application's own, such as a phone's plugin, needs that package in the manifest.",
	id: "imports/manifest",
});
