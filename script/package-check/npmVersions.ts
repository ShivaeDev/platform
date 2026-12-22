import { Config, Effect, Option, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { type ApiClientError, makeApiClient } from "@shivaedev/http/apiClient.ts";
import { Versions } from "#package-check/model.ts";

const PublishedVersion = Schema.Struct({
	dependencies: Schema.optional(Versions),
	dist: Schema.Struct({ tarball: Schema.String }),
	optionalDependencies: Schema.optional(Versions),
	peerDependencies: Schema.optional(Versions),
});
const RegistryPackage = Schema.Struct({ versions: Schema.Record(Schema.String, PublishedVersion) });

export const npmVersions = Effect.fn("Packed.npmVersions")(function* () {
	const registry = yield* Config.String("npm_config_registry").pipe(Config.withDefault("https://registry.npmjs.org"));
	// Abbreviated packuments list every published version, so a long-lived package's document reaches several megabytes.
	const packuments = yield* makeApiClient({ bodyLimit: 32 * 1024 * 1024, cacheFor: "10 minutes", schema: RegistryPackage, source: "npm registry" });
	return Effect.fn("Packed.publishedVersion")(function* ({ name, version }: { name: string; version: string }) {
		const packument = yield* packuments
			.read(HttpClientRequest.get(`${registry}/${encodeURIComponent(name)}`).pipe(HttpClientRequest.accept("application/vnd.npm.install-v1+json")))
			.pipe(Effect.mapError((error) => lookupFailure(name, error)));
		const published = Option.getOrUndefined(packument)?.versions[version];
		if (published === undefined) {
			return;
		}
		// After a publish, npm lists a version for up to minutes before it serves the archive.
		return yield* packuments.send(HttpClientRequest.head(published.dist.tarball)).pipe(
			Effect.as(published),
			Effect.catchIf(
				({ status }) => status === HttpStatus.fromLiteral("NotFound"),
				() => Effect.undefined,
			),
			Effect.mapError((error) => lookupFailure(name, error)),
		);
	});
});

function lookupFailure(name: string, { reason, status }: ApiClientError) {
	return new Error(`npm lookup for ${name} failed ${status === undefined ? `(${reason})` : `with HTTP ${status}`}.`);
}
