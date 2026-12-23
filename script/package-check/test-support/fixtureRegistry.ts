import { join } from "node:path";
import { DateTime, Effect, FileSystem } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { command, writeJson } from "#package-check/io.ts";

interface FixtureManifest extends Readonly<Record<string, unknown>> {
	readonly name: string;
	readonly version: string;
}

interface FixturePackage {
	readonly declarations?: string;
	readonly justReleased?: boolean;
	readonly manifest: FixtureManifest;
}

// tar packs in milliseconds what pnpm pack needs a second for.
export const packFixture = Effect.fn("PackedStory.packFixture")(function* (
	folder: string,
	manifest: FixtureManifest,
	tarball: string,
	files: Readonly<Record<string, string>> = {},
) {
	const fs = yield* FileSystem.FileSystem;
	const contents = join(folder, "package");
	yield* fs.makeDirectory(contents, { recursive: true });
	yield* writeJson(join(contents, "package.json"), manifest);
	for (const [path, source] of Object.entries(files)) {
		yield* fs.writeFileString(join(contents, path), source);
	}
	yield* command(folder, "tar", ["-czf", tarball, "package"]);
});

export const fixtureRegistry = Effect.fn("PackedStory.fixtureRegistry")(function* (root: string, packages: readonly FixturePackage[]) {
	const fs = yield* FileSystem.FileSystem;
	const archives = new Map<string, Uint8Array>();
	for (const [index, { declarations = "", manifest }] of packages.entries()) {
		const packed = join(root, `published-${index}.tgz`);
		yield* packFixture(join(root, `published-${index}`), manifest, packed, { "index.d.ts": declarations });
		archives.set(manifest.name, yield* fs.readFile(packed));
	}
	const now = yield* DateTime.now;
	let origin = "";
	function archive({ params }: FakeHttpRequest) {
		const packed = archives.get(params.name ?? "");
		return packed === undefined ? { status: HttpStatus.fromLiteral("NotFound") } : { chunks: [packed] };
	}
	function metadata({ params }: FakeHttpRequest) {
		const published = packages.find((candidate) => candidate.manifest.name === params.name);
		if (published === undefined) {
			return { status: HttpStatus.fromLiteral("NotFound") };
		}
		const { justReleased = false, manifest } = published;
		return {
			body: {
				"dist-tags": { latest: manifest.version },
				modified: DateTime.formatIso(justReleased ? now : DateTime.subtract(now, { hours: 1 })),
				name: manifest.name,
				time: { [manifest.version]: "2020-01-01T00:00:00.000Z" },
				versions: { [manifest.version]: { ...manifest, dist: { tarball: `${origin}/archives/${encodeURIComponent(manifest.name)}` } } },
			},
		};
	}
	const registry = yield* fakeHttpService({
		routes: {
			archive: { path: "/archives/:name", reply: archive },
			metadata: { path: "/:name", reply: metadata },
		},
	});
	origin = registry.url;
	return registry;
});
