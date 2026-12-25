import { Config, DateTime, Duration, Effect, Option, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { type ApiClientError, makeApiClient } from "@shivaedev/http/apiClient.ts";
import { Versions } from "#package-check/model.ts";

const PublishedVersion = Schema.Struct({
	dependencies: Schema.optional(Versions),
	optionalDependencies: Schema.optional(Versions),
	peerDependencies: Schema.optional(Versions),
});
const RegistryPackage = Schema.Struct({ modified: Schema.DateTimeUtcFromString, versions: Schema.Record(Schema.String, PublishedVersion) });

// For minutes after a publish, one npm server lists a version while another still denies it or its archive. The longest wait in our CI was four minutes.
const SETTLES_WITHIN = Duration.minutes(10);

export const npmVersions = Effect.fn("Packed.npmVersions")(function* () {
	const registry = yield* Config.String("npm_config_registry").pipe(Config.withDefault("https://registry.npmjs.org"));
	// Abbreviated packuments list every published version, so a long-lived package's document reaches several megabytes.
	const packuments = yield* makeApiClient({ bodyLimit: 32 * 1024 * 1024, cacheFor: "10 minutes", source: "npm registry" });
	return Effect.fn("Packed.publishedVersion")(function* ({ name, version }: { name: string; version: string }) {
		const packument = yield* packuments
			.read(
				HttpClientRequest.get(`${registry}/${encodeURIComponent(name)}`).pipe(HttpClientRequest.accept("application/vnd.npm.install-v1+json")),
				RegistryPackage,
			)
			.pipe(Effect.mapError((error) => lookupFailure(name, error)));
		if (Option.isNone(packument)) {
			return;
		}
		const { modified, versions } = packument.value;
		const published = versions[version];
		if (published === undefined) {
			return;
		}
		const settled = DateTime.isLessThan(DateTime.addDuration(modified, SETTLES_WITHIN), yield* DateTime.now);
		return { ...published, settled };
	});
});

function lookupFailure(name: string, { reason, status }: ApiClientError) {
	return new Error(`npm lookup for ${name} failed ${status === undefined ? `(${reason})` : `with HTTP ${status}`}.`);
}
