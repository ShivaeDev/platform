import { documentedImports as documentedReferences } from "@shivaedev/quality/docs/documentedImports.ts";

export interface DocumentedImport {
	readonly name?: string;
	readonly source: string;
	readonly specifier: string;
	readonly typeOnly?: boolean;
}

export function packageName(specifier: string): string {
	return specifier.split("/").slice(0, 2).join("/");
}

export function importLabel(entry: DocumentedImport, versions: Readonly<Record<string, string>>): string {
	const name = packageName(entry.specifier);
	return `${name}@${versions[name] ?? "(no pinned version)"}: import ${entry.name ?? "*"} from ${entry.specifier} (${entry.source})`;
}

export function documentedImports(markdown: string, source: string, owner?: string): DocumentedImport[] {
	const imports = documentedReferences(markdown, { owner, packages: (name) => name.startsWith("@shivaedev/") }).map(
		({ name, specifier, typeOnly }): DocumentedImport => ({
			...(name === undefined ? {} : { name }),
			source,
			specifier,
			...(typeOnly === undefined ? {} : { typeOnly }),
		}),
	);
	return imports.filter((entry, index) => imports.findIndex((other) => JSON.stringify(other) === JSON.stringify(entry)) === index);
}

export function importProbe(entry: DocumentedImport, index: number): string {
	const specifier = JSON.stringify(entry.specifier);
	if (entry.name === undefined) {
		return `export * as entry${index} from ${specifier};`;
	}
	// Prose does not say whether a name is a value or a type, and `export type` compiles for either.
	return entry.typeOnly === undefined
		? `export type { ${entry.name} as entry${index} } from ${specifier};`
		: `export { ${entry.typeOnly ? "type " : ""}${entry.name} as entry${index} } from ${specifier};`;
}
