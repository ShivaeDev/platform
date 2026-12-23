import { builtinName } from "#adapters/builtinName.ts";
import type { Endpoint } from "#imports/Endpoint.ts";
import type { Crossings, FenceGraph } from "#imports/fences/crossings.ts";
import { isNamed } from "#imports/fences/matcherOf.ts";
import type { Chain, ExampleStep, Fence, Listed, Selector } from "#imports/fences/model.ts";
import { packageNameOf } from "#imports/packageName.ts";
import type { WorkspacePackage } from "#imports/workspace.ts";

interface Policy {
	readonly crossings: readonly { readonly crossed: Crossings; readonly name: string }[];
	readonly files: readonly string[];
	readonly packages: readonly WorkspacePackage[];
}

const PACKAGE_NAME = /^(?:@[^/]+\/)?[^@./][^/]*$/u;

const SCOPE = /^@[^/]+$/u;

function listed(selector: Selector): readonly Listed[] {
	switch (selector.kind) {
		case "anything":
		case "workspace":
			return [];
		case "anyOf":
			return selector.members.flatMap(listed);
		case "except":
			return [selector.base, ...selector.excluded].flatMap(listed);
		default:
			return [selector];
	}
}

function nameProblem({ files, packages }: Policy, kind: Listed["kind"], name: string): string | undefined {
	switch (kind) {
		case "files":
			return files.includes(name) ? undefined : "is no checked file";
		case "folders":
			return files.some((file) => file.startsWith(`${name}/`)) ? undefined : "holds no checked file";
		case "modules":
			return builtinName(name) !== undefined || PACKAGE_NAME.test(name) ? undefined : "is no package name";
		case "packages":
			return packages.some((candidate) => isNamed(candidate, name)) ? undefined : "is no workspace package";
		case "scopes":
			return SCOPE.test(name) ? undefined : 'is no scope such as "@types"';
	}
}

function endpointOf(step: ExampleStep): Endpoint {
	return typeof step === "string"
		? { kind: "file", path: step }
		: { kind: "external", package: packageNameOf(step.external), specifier: step.external };
}

function graphOf(chain: Chain): FenceGraph {
	const modules = chain.filter((step) => typeof step === "string");
	const edges = chain.slice(1).map((step, index) => ({
		from: modules[index] ?? "",
		kind: "import" as const,
		line: 1,
		specifier: "",
		to: endpointOf(step),
		type: false,
	}));
	return { edges, ignoredEdges: [], modules };
}

function exampleProblems({ crossings, files }: Policy, fence: Fence): readonly string[] {
	return (["illegal", "legal"] as const).flatMap((kind) => {
		const chain = fence.examples[kind];
		const missing = chain.filter((step) => typeof step === "string" && !files.includes(step));
		if (missing.length > 0) {
			return missing.map((step) => `the ${kind} example names "${step}", which is no checked file`);
		}
		const crossed = crossings.flatMap(({ crossed: crossedBy, name }) => (crossedBy(graphOf(chain)).length > 0 ? [name] : [])).join(", ");
		const example = `the ${kind} example ${chain.map((step) => (typeof step === "string" ? step : step.external)).join(" -> ")}`;
		if (kind === "legal") {
			return crossed === "" ? [] : [`${example} crosses ${crossed}`];
		}
		return crossed === fence.name ? [] : [`${example} must cross this fence alone, and crosses ${crossed || "none"}`];
	});
}

export function policyProblems(policy: Policy, fences: readonly Fence[]): readonly string[] {
	return fences.flatMap((fence, index) => {
		const selectors = [...listed(fence.from), ...listed(fence.prohibition.to)];
		const problems = selectors.flatMap(({ kind, names }) =>
			names.flatMap((name) => {
				const problem = nameProblem(policy, kind, name);
				return problem === undefined ? [] : [`${kind}("${name}") ${problem}`];
			}),
		);
		if (fences.findIndex(({ name }) => name === fence.name) < index) {
			problems.unshift("an earlier fence has this name");
		}
		return (problems.length > 0 ? problems : exampleProblems(policy, fence)).map((problem) => `fence "${fence.name}": ${problem}`);
	});
}
