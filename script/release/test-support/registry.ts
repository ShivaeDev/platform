import { join } from "node:path";
import { Effect, FileSystem, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { vi } from "vitest";
import { type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";

const Publication = Schema.fromJsonString(Schema.Struct({ name: Schema.String, versions: Schema.Record(Schema.String, Schema.Unknown) }));
const FOREIGN_HOST = "foreign.example.test";

type Versions = ReadonlyMap<string, Readonly<Record<string, unknown>>>;

// Every place where a developer's machine can name another registry and token.
export const foreignMachine = Effect.fn("ReleaseRegistry.foreignMachine")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const home = yield* fs.makeTempDirectoryScoped({ prefix: "release-foreign-machine-" });
	const config = `@shivaedev:registry=https://${FOREIGN_HOST}/\n//${FOREIGN_HOST}/:_authToken=\${NPM_TOKEN}\n`;
	yield* fs.makeDirectory(join(home, "pnpm"));
	yield* fs.writeFileString(join(home, "pnpm/auth.ini"), config);
	yield* fs.writeFileString(join(home, ".npmrc"), config);
	vi.stubEnv("HOME", home);
	vi.stubEnv("NPM_TOKEN", "foreign-token");
	vi.stubEnv("pnpm_config_registry", `https://${FOREIGN_HOST}/`);
	vi.stubEnv("XDG_CONFIG_HOME", home);
	yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllEnvs()));
});

export const releaseRegistry = Effect.fn("ReleaseRegistry.releaseRegistry")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const packages = new Map<string, Versions>();
	const publications: string[] = [];
	function add(name: string, version: string, manifest: Readonly<Record<string, unknown>> = {}) {
		packages.set(name, new Map([...(packages.get(name) ?? []), [version, manifest]]));
	}
	function lookup({ path }: FakeHttpRequest) {
		const name = decodeURIComponent(path.slice(1));
		const versions = [...(packages.get(name) ?? [])];
		if (versions.length === 0) {
			return { body: { error: "Not found" }, status: HttpStatus.fromLiteral("NotFound") };
		}
		return {
			body: {
				"dist-tags": { latest: versions.at(-1)?.[0] },
				name,
				time: Object.fromEntries(versions.map(([version]) => [version, "2026-01-01T00:00:00.000Z"])),
				versions: Object.fromEntries(
					versions.map(([version, manifest]) => [
						version,
						{ dist: { tarball: `https://registry.example.test/${version}.tgz` }, name, version, ...manifest },
					]),
				),
			},
		};
	}
	function publish({ body }: FakeHttpRequest) {
		const { name, versions } = Schema.decodeUnknownSync(Publication)(body.toString());
		for (const version of Object.keys(versions)) {
			publications.push(`${name}@${version}`);
			add(name, version);
		}
		return { body: { ok: true } };
	}
	add("@shivaedev/platform", "0.15.0");
	add("@shivaedev/create-app", "0.9.0");
	const server = yield* fakeHttpService({
		routes: { lookup: { path: "/:path*", reply: lookup }, publish: { method: "PUT", path: "/:path*", reply: publish } },
	});
	yield* fs.writeFileString(join(root, ".npmrc"), `registry=${server.url}/\n//${new URL(server.url).host}/:_authToken=release-stories\n`);
	yield* fs.writeFileString(join(root, ".git/info/exclude"), ".npmrc\n", { flag: "a" });
	return {
		add,
		publications,
		refuseNextUpload: () =>
			server.scriptFault("publish", { kind: "status", reply: { body: { error: "Refused" }, status: HttpStatus.fromLiteral("Forbidden") } }),
	};
});
