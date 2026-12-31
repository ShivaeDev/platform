import { Effect, Order } from "effect";
import { computePlan } from "@shivaedev/releases/planner.ts";
import { readWorkspace } from "@shivaedev/releases/workspace.ts";
import { declarationChanges, driftChangeset } from "#lib/declarationChanges.ts";
import { command } from "#package-check/io.ts";
import { decodeManifest, type Package } from "#package-check/model.ts";
import { npmVersions } from "#package-check/npmVersions.ts";

const GENERATOR = "@shivaedev/create-app";

const plannedReleases = Effect.fn("Packed.plannedReleases")(function* (root: string, drifted: readonly string[]) {
	const { changesets, packages } = yield* readWorkspace(root);
	const drift = driftChangeset(drifted.map((name) => ({ kind: "declarations", name })));
	const { releases } = yield* computePlan(packages, drift === undefined ? changesets : [...changesets, drift], []);
	return releases.map(({ name }) => name);
});

// The archives that stand in for npm: what the next release publishes and what npm may not serve yet. A new app gets every other pin
// from npm, so a starter that needs a change nobody releases fails here.
export const pinnedTarballs = Effect.fn("Packed.pinnedTarballs")(function* (
	root: string,
	packages: readonly Package[],
	pins: Readonly<Record<string, string>>,
) {
	const publishedVersion = yield* npmVersions();
	const built = yield* Effect.forEach(
		packages.filter(({ manifest }) => pins[manifest.name] === manifest.version),
		Effect.fn("Packed.publishedPin")(function* ({ directory, manifest: { name, version }, tarball }) {
			const published = yield* publishedVersion({ name, version });
			const packed = decodeManifest(yield* command(directory, "tar", ["-xzOf", tarball, "package/package.json"]));
			const drifted = published !== undefined && declarationChanges(published, packed).length > 0;
			return { drifted, name, onNpm: published?.settled === true, tarball };
		}),
		{ concurrency: 4 },
	);
	const drifted = built.filter((pkg) => pkg.drifted).map(({ name }) => name);
	const generator = packages.find(({ manifest }) => manifest.name === GENERATOR)?.manifest;
	// A commit that releases create-app leaves the still-pending changesets out of that release, so the create-app it publishes must not rely on them.
	const followsPlan = generator !== undefined && (yield* publishedVersion(generator)) !== undefined;
	const released = new Set(followsPlan ? yield* plannedReleases(root, drifted) : drifted);
	const taken = built.filter(({ name, onNpm }) => released.has(name) || !onNpm).sort((left, right) => Order.String(left.name, right.name));
	yield* Effect.log(`The workspace archives stand in for npm for: ${taken.map(({ name }) => name).join(", ") || "none"}.`);
	return Object.fromEntries(taken.map(({ name, tarball }) => [name, tarball]));
});
