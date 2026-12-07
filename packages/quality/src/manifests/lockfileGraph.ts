import { posix } from "node:path";
import { Schema } from "effect";

const Resolved = Schema.Record(Schema.String, Schema.Struct({ version: Schema.String }));

const Importer = Schema.Struct({
	dependencies: Schema.optionalKey(Resolved),
	devDependencies: Schema.optionalKey(Resolved),
	optionalDependencies: Schema.optionalKey(Resolved),
});

const Versions = Schema.Record(Schema.String, Schema.String);

const Snapshot = Schema.NullOr(Schema.Struct({ dependencies: Schema.optionalKey(Versions), optionalDependencies: Schema.optionalKey(Versions) }));

export const Lockfile = Schema.NullOr(
	Schema.Struct({
		importers: Schema.optionalKey(Schema.Record(Schema.String, Importer)),
		snapshots: Schema.optionalKey(Schema.NullOr(Schema.Record(Schema.String, Snapshot))),
	}),
);

export type Lockfile = NonNullable<typeof Lockfile.Type>;

export type Edge = { readonly importer: string } | { readonly snapshot: string };

export interface Resolution {
	readonly name: string;
	readonly version: string;
}

export function resolution(key: string): Resolution {
	const at = key.indexOf("@", 1);
	const version = key.slice(at + 1);
	const peers = version.indexOf("(");
	return { name: key.slice(0, at), version: peers === -1 ? version : version.slice(0, peers) };
}

// A snapshot names an aliased dependency by its target, `alias: target@version`, and any other by its version.
function snapshotKey(name: string, version: string): string {
	return /^\d/u.test(version) ? `${name}@${version}` : version;
}

export function edge(importer: string, name: string, version: string): Edge {
	return version.startsWith("link:")
		? { importer: posix.normalize(posix.join(importer, version.slice("link:".length))) }
		: { snapshot: snapshotKey(name, version) };
}

export function directDependencies(lockfile: Lockfile, importer: string, development: boolean): readonly (readonly [string, string])[] {
	const entry = lockfile.importers?.[importer];
	const fields = development
		? [entry?.dependencies, entry?.devDependencies, entry?.optionalDependencies]
		: [entry?.dependencies, entry?.optionalDependencies];
	return fields.flatMap((field) => Object.entries(field ?? {}).map(([name, { version }]) => [name, version] as const));
}

function edges(lockfile: Lockfile, from: Edge): readonly Edge[] {
	if ("importer" in from) {
		return directDependencies(lockfile, from.importer, false).map(([name, version]) => edge(from.importer, name, version));
	}
	const snapshot = lockfile.snapshots?.[from.snapshot];
	return [snapshot?.dependencies, snapshot?.optionalDependencies].flatMap((field) =>
		Object.entries(field ?? {}).map(([name, version]) => ({ snapshot: snapshotKey(name, version) })),
	);
}

// Linked workspace packages install their dependencies for the application, but not their development dependencies.
export function reachedSnapshots(lockfile: Lockfile, start: Edge): ReadonlySet<string> {
	const seen = new Set<string>();
	const reached = new Set<string>();
	const pending = [start];
	for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
		const id = "importer" in next ? `importer:${next.importer}` : next.snapshot;
		if (seen.has(id)) {
			continue;
		}
		seen.add(id);
		if ("snapshot" in next) {
			reached.add(next.snapshot);
		}
		pending.push(...edges(lockfile, next));
	}
	return reached;
}
