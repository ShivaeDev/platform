import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { command, writeJson } from "#package-check/io.ts";

interface FixturePackage {
	readonly declarations: string;
	readonly manifest: Readonly<Record<string, unknown>> & { readonly name: string; readonly version: string };
}

export const fixtureRegistry = Effect.fn("PackedStory.fixtureRegistry")(function* (root: string, packages: readonly FixturePackage[]) {
	const fs = yield* FileSystem.FileSystem;
	const archives = new Map<string, Uint8Array>();
	for (const [index, { declarations, manifest }] of packages.entries()) {
		const source = join(root, `published-${index}`);
		yield* fs.makeDirectory(source);
		yield* writeJson(join(source, "package.json"), manifest);
		yield* fs.writeFileString(join(source, "index.d.ts"), declarations);
		const packed = join(root, `published-${index}.tgz`);
		yield* command(source, "pnpm", ["pack", "--out", packed]);
		archives.set(manifest.name, yield* fs.readFile(packed));
	}
	let origin = "";
	function archive({ params }: FakeHttpRequest) {
		const packed = archives.get(params.name ?? "");
		return packed === undefined ? { status: HttpStatus.fromLiteral("NotFound") } : { chunks: [packed] };
	}
	function metadata({ params }: FakeHttpRequest) {
		const manifest = packages.find((candidate) => candidate.manifest.name === params.name)?.manifest;
		if (manifest === undefined) {
			return { status: HttpStatus.fromLiteral("NotFound") };
		}
		return {
			body: {
				"dist-tags": { latest: manifest.version },
				name: manifest.name,
				time: { [manifest.version]: "2020-01-01T00:00:00.000Z" },
				versions: { [manifest.version]: { ...manifest, dist: { tarball: `${origin}/archives/${encodeURIComponent(manifest.name)}` } } },
			},
		};
	}
	const registry = yield* fakeHttpService({
		routes: {
			archive: { path: "/archives/:name", reply: archive },
			archiveLookup: { method: "HEAD", path: "/archives/:name", reply: archive },
			metadata: { path: "/:name", reply: metadata },
		},
	});
	origin = registry.url;
	return registry;
});
