import { Effect } from "effect";
import { requireThat } from "#package-check/io.ts";
import type { Package } from "#package-check/model.ts";

export const consumerDependencies = Effect.fn("Packed.consumerDependencies")(function* (
	pkg: Package,
	packages: readonly Package[],
	imports: ReadonlySet<string>,
	omitOptionalPeers = false,
	shell = false,
) {
	const closure = workspaceClosure(pkg, packages, imports, omitOptionalPeers);
	const dependencies: Record<string, string> = {
		"@types/node": "catalog:",
		"@typescript/native": "catalog:",
		effect: "catalog:",
	};
	for (const entry of closure.values()) {
		Object.assign(dependencies, peers(entry, omitOptionalPeers, entry === pkg));
		Object.assign(dependencies, fixtureDependencies(entry, imports));
	}
	const tarballs = Object.fromEntries([...closure.values()].map((entry) => [entry.manifest.name, entry.tarball]));
	for (const [name, tarball] of Object.entries(tarballs)) {
		dependencies[name] = `file:${tarball}`;
	}
	const declared = shell
		? Object.fromEntries(Object.entries(dependencies).filter(([name]) => !(name in tarballs) || name === pkg.manifest.name))
		: dependencies;
	for (const name of imports) {
		yield* requireThat(
			name in declared || name in (pkg.manifest.dependencies ?? {}) || name.startsWith("node:"),
			`${pkg.manifest.name}: fixture import ${name} is not declared`,
		);
	}
	return { dependencies: declared, tarballs };
});

function workspaceClosure(pkg: Package, packages: readonly Package[], imports: ReadonlySet<string>, omitOptionalPeers: boolean) {
	const closure = new Map<string, Package>();
	function visit(entry: Package): void {
		if (closure.has(entry.manifest.name)) {
			return;
		}
		closure.set(entry.manifest.name, entry);
		for (const dependency of packages) {
			const edges = { ...entry.manifest.dependencies, ...peers(entry, omitOptionalPeers, entry === pkg), ...entry.manifest.optionalDependencies };
			if (edges[dependency.manifest.name] === "workspace:*" || imports.has(dependency.manifest.name)) {
				visit(dependency);
			}
		}
	}
	visit(pkg);
	return closure;
}

function fixtureDependencies(entry: Package, imports: ReadonlySet<string>): Record<string, string> {
	return Object.fromEntries(
		Object.entries({ ...entry.manifest.dependencies, ...entry.manifest.devDependencies })
			.filter(([name]) => name.startsWith("@types/") || imports.has(name))
			.map(([name, version]) => [name, version]),
	);
}

function peers(pkg: Package, omitOptionalPeers: boolean, includeWorkspaceIntegrations: boolean) {
	return Object.fromEntries(
		Object.entries(pkg.manifest.peerDependencies ?? {}).filter(
			([name, version]) =>
				pkg.manifest.peerDependenciesMeta?.[name]?.optional !== true
				|| (!omitOptionalPeers && (includeWorkspaceIntegrations || !version.startsWith("workspace:"))),
		),
	);
}
