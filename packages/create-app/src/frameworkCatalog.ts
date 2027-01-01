import { newer } from "#newer.ts";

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

function catalogOf(block: string) {
	return block.startsWith("catalog:") ? "" : "framework";
}

function catalogBlocks(workspace: string) {
	return new Map([...workspace.matchAll(CATALOGS)].map(([block]) => [catalogOf(block), block]));
}

export function catalogPins(workspace: string) {
	return new Map([...catalogBlocks(workspace).values()].flatMap((block) => [...pinsOf(block)]));
}

// An application can add a library that a framework package works with and the starter does not use, such as a Capacitor plugin.
export function withPeers(starter: string, repository: string, peers: ReadonlySet<string>) {
	const own = catalogPins(starter);
	const added = [...catalogPins(repository)].filter(([name]) => peers.has(name) && !own.has(name));
	const lines = added.map(([name, version]) => `  ${JSON.stringify(name)}: ${version}\n`).join("");
	return starter.replace(CATALOGS, (block) => (catalogOf(block) === "" ? `${block.trimEnd()}\n${lines}` : block));
}

function catalogReferences(source: string, catalog = "") {
	return new Set(
		[...source.matchAll(/(?<name>[@\w./-]+)["']?[ \t]*:[ \t]*["']?catalog:(?<catalog>\w*)/gu)].flatMap(({ groups }) =>
			groups?.name !== undefined && groups.catalog === catalog ? [groups.name] : [],
		),
	);
}

export function referencedCatalogs(workspace: string, manifest: string, app = "") {
	const references = new Set(["", "framework"].flatMap((catalog) => [...catalogReferences(`${manifest}\n${workspace}`, catalog)]));
	const own = catalogBlocks(app);
	// Both sides of an update carry the app's own pins, so the merge never touches them and raisePins alone sets them.
	return workspace.replace(CATALOGS, (block) => own.get(catalogOf(block)) ?? keepPins(block, (name) => references.has(name)));
}

export function raisePins(workspace: string, sources: string, starter: string) {
	const versions = catalogPins(starter);
	return workspace.replace(CATALOGS, (block) => {
		const catalog = catalogOf(block);
		const references = catalogReferences(sources, catalog);
		const current = pinsOf(block);
		const kept = keepPins(block, (name) => references.has(name))
			.split("\n")
			.map((line) =>
				line.replace(PIN, (pin, start: string, name: string, version: string) => {
					const next = versions.get(name);
					return next !== undefined && newer(next, version) ? `${start}${next}` : pin;
				}),
			)
			.join("\n");
		const indent = catalog === "" ? "  " : "    ";
		const added = [...versions].filter(([name]) => references.has(name) && !current.has(name));
		return `${kept.trimEnd()}\n${added.map(([name, version]) => `${indent}${JSON.stringify(name)}: ${JSON.stringify(version)}\n`).join("")}`;
	});
}
