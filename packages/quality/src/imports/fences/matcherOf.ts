import type { Endpoint } from "#imports/Endpoint.ts";
import type { Listed, Selector } from "#imports/fences/model.ts";
import { packageNameOf } from "#imports/packageName.ts";
import { packageOf, type WorkspacePackage } from "#imports/workspace.ts";

export type Matcher = (endpoint: Endpoint) => boolean;

export function isNamed({ name: full }: WorkspacePackage, name: string): boolean {
	return full === name || full.endsWith(`/${name}`);
}

function listedMatcher(packages: readonly WorkspacePackage[], { kind, names }: Listed): Matcher {
	switch (kind) {
		case "files":
			return (endpoint) => endpoint.kind === "file" && names.includes(endpoint.path);
		case "folders":
			return (endpoint) => endpoint.kind === "file" && names.some((folder) => endpoint.path.startsWith(`${folder}/`));
		case "modules": {
			const modules = names.map(packageNameOf);
			return (endpoint) =>
				endpoint.kind === "external" && modules.some((name) => endpoint.package === name || endpoint.package.startsWith(`${name}/`));
		}
		case "packages": {
			const owners = new Set(packages.filter((owner) => names.some((name) => isNamed(owner, name))));
			return (endpoint) => {
				const owner = endpoint.kind === "file" ? packageOf(packages, endpoint.path) : undefined;
				return owner !== undefined && owners.has(owner);
			};
		}
		case "scopes":
			return (endpoint) => endpoint.kind === "external" && names.some((scope) => endpoint.package.startsWith(`${scope}/`));
	}
}

export function matcherOf(packages: readonly WorkspacePackage[], selector: Selector): Matcher {
	switch (selector.kind) {
		case "anything":
			return () => true;
		case "anyOf": {
			const members = selector.members.map((member) => matcherOf(packages, member));
			return (endpoint) => members.some((matches) => matches(endpoint));
		}
		case "except": {
			const base = matcherOf(packages, selector.base);
			const excluded = selector.excluded.map((member) => matcherOf(packages, member));
			return (endpoint) => base(endpoint) && !excluded.some((matches) => matches(endpoint));
		}
		case "workspace":
			return (endpoint) => endpoint.kind === "file" && packageOf(packages, endpoint.path) !== undefined;
		default:
			return listedMatcher(packages, selector);
	}
}
