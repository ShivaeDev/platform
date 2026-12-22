export function frameworkCatalog(source: string, versions: Readonly<Record<string, string>>) {
	const entries = Object.entries(versions)
		.map(([name, version]) => `    ${JSON.stringify(name)}: ${JSON.stringify(version)}\n`)
		.join("");
	return `${source.trimEnd()}\n\ncatalogs:\n  framework:\n${entries}`;
}
