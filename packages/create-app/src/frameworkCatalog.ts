const FRAMEWORK = /^ {2}framework:\n(?<pins>(?: {4}.*(?:\n|$))*)/mu;
const CATALOGS = /^(?:catalog:\n(?: {2}.*(?:\n|$))*| {2}framework:\n(?: {4}.*(?:\n|$))*)/gmu;
const PIN = /^(?<start> +["']?(?<name>[^"':\s#]+)["']?: +["']?)(?<version>[^"'\s#]+)/u;

export function frameworkCatalog(source: string, versions: Readonly<Record<string, string>>) {
	const entries = Object.entries(versions)
		.map(([name, version]) => `    ${JSON.stringify(name)}: ${JSON.stringify(version)}\n`)
		.join("");
	return `${source.trimEnd()}\n\ncatalogs:\n  framework:\n${entries}`;
}

function pinsOf(block: string) {
	return new Map(
		block.split("\n").flatMap((line) => {
			const pin = PIN.exec(line)?.groups;
			return pin?.name === undefined || pin.version === undefined ? [] : [[pin.name, pin.version] as const];
		}),
	);
}

function keepPins(block: string, keep: (name: string) => boolean) {
	return block
		.split("\n")
		.filter((line) => {
			const name = PIN.exec(line)?.groups?.name;
			return name === undefined || keep(name);
		})
		.join("\n");
}

export function frameworkPins(workspace: string) {
	return pinsOf(FRAMEWORK.exec(workspace)?.groups?.pins ?? "");
}

export function catalogReferences(source: string, catalog = "") {
	return new Set(
		[...source.matchAll(/(?<name>[@\w./-]+)["']?[ \t]*:[ \t]*["']?catalog:(?<catalog>\w*)/gu)].flatMap(({ groups }) =>
			groups?.name !== undefined && groups.catalog === catalog ? [groups.name] : [],
		),
	);
}

export function referencedCatalogs(workspace: string, manifest: string, app = "") {
	const references = new Set(["", "framework"].flatMap((catalog) => [...catalogReferences(`${manifest}\n${workspace}`, catalog)]));
	const own = new Set([...app.matchAll(CATALOGS)].flatMap(([block]) => [...pinsOf(block).keys()]));
	const pruned = workspace.replace(CATALOGS, (block) => keepPins(block, (name) => references.has(name) || own.has(name)));
	// Both sides of an update carry the app's own framework pins, so the merge never touches them and updateFrameworkPins alone sets them.
	const pins = FRAMEWORK.exec(app)?.[0];
	return pins === undefined ? pruned : pruned.replace(FRAMEWORK, () => pins);
}

export function updateFrameworkPins(workspace: string, references: ReadonlySet<string>, versions: ReadonlyMap<string, string>) {
	return workspace.replace(FRAMEWORK, (block) => {
		const current = pinsOf(block);
		const kept = keepPins(block, (name) => references.has(name))
			.split("\n")
			.map((line) =>
				line.replace(PIN, (pin, start: string, name: string, version: string) => {
					const next = versions.get(name);
					return next !== undefined && next.localeCompare(version, "en", { numeric: true }) > 0 ? `${start}${next}` : pin;
				}),
			)
			.join("\n");
		const added = [...versions].filter(([name]) => references.has(name) && !current.has(name));
		return `${kept.trimEnd()}\n${added.map(([name, version]) => `    ${JSON.stringify(name)}: ${JSON.stringify(version)}\n`).join("")}`;
	});
}
