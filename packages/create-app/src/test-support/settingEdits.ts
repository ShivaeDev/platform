type Entries = Readonly<Record<string, string | null>>;
type Section = "dependencies" | "devDependencies" | "scripts";

// Git merges line by line, so an entry changes on its own line, and new entries of my-app and of the starter meet at the top of the section.
function withEntries(source: string, header: string, entries: Entries, write: (name: string, value: string) => string): string {
	return Object.entries(entries).reduce((text, [name, value]) => {
		const start = text.indexOf(header) + header.length;
		if (start < header.length) {
			throw new Error(`There is no ${header.trim()} to edit`);
		}
		const [above, section] = [text.slice(0, start), text.slice(start)];
		const line = new RegExp(`^\\s*"?${RegExp.escape(name)}"?: .*\\n`, "mu");
		const written = value === null ? "" : write(name, value);
		return above + (line.test(section) ? section.replace(line, () => written) : written + section);
	}, source);
}

export function packageJson(changes: Partial<Record<Section, Entries>>) {
	return (source: string) =>
		Object.entries(changes).reduce(
			(text, [section, entries]) =>
				withEntries(text, `"${section}": {\n`, entries, (name, value) => `\t\t${JSON.stringify(name)}: ${JSON.stringify(value)},\n`),
			source,
		);
}

export function pins(versions: Entries) {
	return (source: string) => withEntries(source, "\ncatalog:\n", versions, (name, version) => `  ${JSON.stringify(name)}: ${version}\n`);
}

export function pieces(versions: Entries) {
	return (source: string) => withEntries(source, "\n  framework:\n", versions, (name, version) => `    ${JSON.stringify(name)}: ${version}\n`);
}
