import { join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { ConfigProvider, Effect, FileSystem, Logger } from "effect";
import { FetchHttpClient } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { writeJson } from "#package-check/io.ts";
import type { Package } from "#package-check/model.ts";
import { pinnedTarballs } from "#package-check/pinnedTarballs.ts";
import { fixtureRegistry, packFixture } from "#package-check/test-support/fixtureRegistry.ts";

const CREATE_APP = "@shivaedev/create-app";

function manifest(name: string, fields: Readonly<Record<string, unknown>> = {}) {
	return { name: `@fixture/${name}`, version: "1.0.0", ...fields };
}

function dependsOn(name: string) {
	return { dependencies: { [`@fixture/${name}`]: "1.0.0" } };
}

const PUBLISHED = [
	manifest("changed", { peerDependencies: { effect: "4.1.0" } }),
	manifest("listed"),
	manifest("older"),
	manifest("outside"),
	manifest("released", { peerDependencies: { effect: "4.1.0" } }),
	manifest("unchanged"),
	manifest("uses-changed", dependsOn("changed")),
	manifest("uses-released", dependsOn("released")),
	{ name: CREATE_APP, version: "1.0.0" },
];

const BUILT = [
	manifest("changed", { ...dependsOn("unchanged"), peerDependencies: { effect: "4.1.1" } }),
	manifest("listed"),
	manifest("new"),
	manifest("older", { version: "1.1.0" }),
	manifest("released", { peerDependencies: { effect: "4.1.1" } }),
	manifest("unchanged"),
	manifest("uses-changed", dependsOn("changed")),
	manifest("uses-released", dependsOn("released")),
];

export const starterPins = storyKit({
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "starter-pins-" });
		const registry = yield* fixtureRegistry(
			root,
			PUBLISHED.map((published) => ({ manifest: published })),
		);
		// For minutes after a publish npm lists a version whose archive it does not serve yet.
		for (const route of ["archive", "archiveLookup"]) {
			yield* registry.scriptFault(
				route,
				{ kind: "status", reply: { status: HttpStatus.fromLiteral("NotFound") } },
				{ params: { name: "@fixture/listed" }, repeat: true },
			);
		}
		const packages: Package[] = [];
		for (const built of BUILT) {
			const folder = built.name.replace("@fixture/", "");
			const directory = join(root, "packages", folder);
			yield* fs.makeDirectory(directory, { recursive: true });
			yield* writeJson(join(directory, "package.json"), built);
			const tarball = join(root, `${folder}.tgz`);
			yield* packFixture(join(root, "packed", folder), built, tarball);
			packages.push({ directory, manifest: built, tarball });
		}
		yield* fs.makeDirectory(join(root, ".changeset"));
		yield* fs.writeFileString(join(root, ".changeset/ports.md"), '---\n"@fixture/released": minor\n---\n\n### Added\n\n- Ports.\n');
		return { createApp: "1.0.0", packages, registry, root };
	},
	layer: NodeServices.layer,
	name: "starter pins",
	stages: ["release"],
	verbs: (engine, story) => ({
		choosesSources: Effect.fn("StarterPins.choosesSources")(function* () {
			story.tell("the packed starter job chooses where each package that the starter pins comes from");
			const { createApp, packages, registry, root } = engine;
			const lines: string[] = [];
			const failure = yield* pinnedTarballs(
				root,
				[...packages, { directory: join(root, "packages/create-app"), manifest: { name: CREATE_APP, version: createApp }, tarball: "" }],
				Object.fromEntries([...BUILT, ...PUBLISHED].filter(({ name }) => name !== CREATE_APP).map(({ name }) => [name, "1.0.0"])),
			).pipe(
				Effect.provide(FetchHttpClient.layer),
				Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ "npm_config_registry": registry.url }))),
				Effect.provide(Logger.layer([Logger.make(({ message }) => lines.push(...[message].flat().map(String)))])),
				Effect.match({ onFailure: (error) => [error.message], onSuccess: () => [] }),
			);
			return [...lines, ...failure];
		}),
	}),
});

export const releasesCreateApp = starterPins.trait("release", "the commit releases create-app 1.1.0, which npm does not have yet", (engine) => {
	engine.createApp = "1.1.0";
});

export const registryUnavailable = starterPins.trait("release", "npm cannot answer package lookups", function* ({ registry }) {
	yield* registry.scriptFault("metadata", { kind: "status", reply: { status: HttpStatus.fromLiteral("ServiceUnavailable") } }, { repeat: true });
});
