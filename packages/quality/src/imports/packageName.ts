import { builtinName } from "#adapters/builtinName.ts";

const TYPES_SCOPE = "@types";

const TYPES_SCOPE_SEPARATOR = "__";

function typedName(name: string): string {
	return name.includes(TYPES_SCOPE_SEPARATOR) ? `@${name.replace(TYPES_SCOPE_SEPARATOR, "/")}` : name;
}

export function nameAt(path: string): string {
	const [first = "", second] = path.split("/");
	if (second === undefined || !first.startsWith("@")) {
		return first;
	}
	return first === TYPES_SCOPE ? typedName(second) : `${first}/${second}`;
}

// Effect, the packages of Effect and platform, and those of the repository itself.
export function ownPackage(name: string, workspace: ReadonlySet<string>): boolean {
	return name === "effect" || name.startsWith("@effect/") || name.startsWith("@shivaedev/") || workspace.has(name);
}

// The example checker and the graph name a package through this one function, so a fence example and a real import cannot disagree.
export function packageNameOf(specifier: string): string {
	return builtinName(specifier) ?? nameAt(specifier);
}
