import { posix } from "node:path";
import { Effect } from "effect";
import { importEntry, importKey } from "#package-check/imports.ts";
import { command } from "#package-check/io.ts";
import { bins, type Manifest, type Package, targets } from "#package-check/model.ts";

export interface Entry {
	readonly json: boolean;
	readonly specifier: string;
}

function starOf(pattern: string, path: string): string | undefined {
	const [prefix = "", suffix = ""] = posix.normalize(pattern).split("*");
	return path.length > prefix.length + suffix.length && path.startsWith(prefix) && path.endsWith(suffix)
		? path.slice(prefix.length, path.length - suffix.length)
		: undefined;
}

function sourceTargets(value: unknown): string[] {
	return typeof value === "object" && value !== null && "@shivaedev/source" in value ? targets(value["@shivaedev/source"]) : targets(value);
}

function blocked(manifest: Manifest, subpath: string): boolean {
	return importEntry(manifest.exports ?? {}, subpath) === null;
}

function specifierOf(manifest: Manifest, subpath: string): string {
	return subpath === "." ? manifest.name : `${manifest.name}${subpath.slice(1)}`;
}

// The source target enumerates a pattern's modules, so every packed source module must also ship its dist targets. Executables stay out: importing one runs it.
function stars(manifest: Manifest, value: unknown, packed: ReadonlySet<string>): string[] {
	const executables = new Set(Object.values(bins(manifest)).map((bin) => posix.normalize(bin)));
	const found = new Set(sourceTargets(value).flatMap((target) => [...packed].flatMap((path) => starOf(target, path) ?? [])));
	return [...found]
		.filter((star) => !targets(value).some((target) => executables.has(posix.normalize(target.replaceAll("*", star)))))
		.toSorted((left, right) => left.localeCompare(right));
}

function exposedStars(manifest: Manifest, key: string, value: unknown, packed: ReadonlySet<string>): string[] {
	return stars(manifest, value, packed).filter((star) => importKey(manifest.exports ?? {}, key.replace("*", star)) === key);
}

function patterns(manifest: Manifest): [string, unknown][] {
	return Object.entries(manifest.exports ?? {}).filter(([key, value]) => key.includes("*") && value !== null);
}

export function exportTargets(manifest: Manifest, packed: ReadonlySet<string>): string[] {
	return Object.entries(manifest.exports ?? {}).flatMap(([key, value]) =>
		key.includes("*")
			? exposedStars(manifest, key, value, packed).flatMap((star) => targets(value).map((target) => target.replaceAll("*", star)))
			: targets(value),
	);
}

// A stylesheet is exported for bundlers, so no program imports it as a module. The archive check still asks for the file.
export function exportEntries(manifest: Manifest, packed: ReadonlySet<string>): Entry[] {
	const executables = new Set(Object.values(bins(manifest)).map((bin) => posix.normalize(bin)));
	return Object.entries(manifest.exports ?? {})
		.filter(([key, value]) => value !== null && !key.endsWith(".css") && !targets(value).some((target) => executables.has(posix.normalize(target))))
		.flatMap(([key, value]) => {
			const json = targets(value).some((target) => target.endsWith(".json"));
			const subpaths = key.includes("*") ? exposedStars(manifest, key, value, packed).map((star) => key.replace("*", star)) : [key];
			return subpaths.map((subpath) => ({ json, specifier: specifierOf(manifest, subpath) }));
		});
}

export function blockedEntries(manifest: Manifest, packed: ReadonlySet<string>): string[] {
	const exact = Object.entries(manifest.exports ?? {})
		.filter(([key, value]) => !key.includes("*") && value === null)
		.map(([key]) => specifierOf(manifest, key));
	const masked = patterns(manifest).flatMap(([key, value]) =>
		stars(manifest, value, packed)
			.map((star) => key.replace("*", star))
			.filter((subpath) => blocked(manifest, subpath))
			.map((subpath) => specifierOf(manifest, subpath)),
	);
	return [...new Set([...exact, ...masked])];
}

export function packedFiles(pkg: Package) {
	return Effect.map(
		command(pkg.directory, "tar", ["-tzf", pkg.tarball]),
		(listing) =>
			new Set(
				listing
					.trim()
					.split("\n")
					.map((path) => posix.relative("package", path)),
			),
	);
}
