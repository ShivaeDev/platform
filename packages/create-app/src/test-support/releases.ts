import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { type FakeHttpReply, type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";

export const releases = Effect.fn("CreateAppStory.releases")(function* (root: string) {
	const archives = new Map<string, Uint8Array>();
	function answer({ params }: FakeHttpRequest): FakeHttpReply {
		if (params.path?.endsWith(".tgz")) {
			const archive = archives.get(params.path.slice(0, -4));
			return archive === undefined
				? { status: HttpStatus.fromLiteral("NotFound") }
				: { body: archive, headers: { "content-type": "application/octet-stream" } };
		}
		const versions = Object.fromEntries(
			[...archives.keys()].map((version) => [version, { dist: { tarball: `${server.url}/${version}.tgz` }, name: "@shivaedev/create-app", version }]),
		);
		return { body: { name: "@shivaedev/create-app", versions } };
	}
	const server = yield* fakeHttpService({ routes: { registry: { path: "/:path*", reply: answer } } });
	return {
		origin: server.url,
		publish: Effect.fn("CreateAppStory.publish")(function* (version: string, template: string) {
			const directory = join(root, "release");
			mkdirSync(join(directory, "package"), { recursive: true });
			writeFileSync(join(directory, "package/package.json"), JSON.stringify({ name: "@shivaedev/create-app", version }));
			writeFileSync(join(directory, "package/template.json"), readFileSync(template));
			// Command output is text, so tar writes the binary archive to a file instead of stdout.
			yield* commandOutput("tar", ["-czf", "package.tgz", "package"], { cwd: directory });
			archives.set(version, readFileSync(join(directory, "package.tgz")));
		}),
	};
});
