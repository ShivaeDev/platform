import { Effect, Option, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { type ApiClientError, makeApiClient } from "@shivaedev/http/apiClient.ts";
import { PostgresImageRefused } from "#railway/PostgresImageRefused.ts";
import { postgresCmd, postgresEntrypoint } from "#railway/postgresStartCommand.ts";

const MANIFEST_TYPES =
	"application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json";
const PullToken = Schema.Struct({ token: Schema.String });
const Manifest = Schema.Struct({
	config: Schema.optionalKey(Schema.Struct({ digest: Schema.String })),
	manifests: Schema.optionalKey(
		Schema.Array(Schema.Struct({ digest: Schema.String, platform: Schema.optionalKey(Schema.Struct({ os: Schema.String })) })),
	),
});
const ImageConfig = Schema.Struct({
	config: Schema.Struct({ Cmd: Schema.optionalKey(Schema.Unknown), Entrypoint: Schema.optionalKey(Schema.Unknown) }),
});
const registry = { bodyLimit: 1024 * 1024, source: "ghcr" } as const;

function registryFailure({ reason, status }: Pick<ApiClientError, "reason" | "status">) {
	return status === undefined ? `Registry request failed: ${reason}` : `Registry request failed: HTTP ${status}`;
}

export const checkPostgresImage = Effect.fn("Railway.checkPostgresImage")(function* (image: string) {
	const [repository, tag] = image.replace("ghcr.io/", "").split(":");
	function refuse(reason: string) {
		return Effect.fail(new PostgresImageRefused({ image, reason }));
	}
	const tokens = yield* makeApiClient({ ...registry, schema: PullToken });
	const manifests = yield* makeApiClient({ ...registry, schema: Manifest });
	const configs = yield* makeApiClient({ ...registry, schema: ImageConfig });
	const base = `https://ghcr.io/v2/${repository}`;
	function failed(error: Pick<ApiClientError, "reason" | "status">) {
		return refuse(registryFailure(error));
	}
	// The registry answers a missing repository, tag or blob with HTTP 404, which the image check refuses like any failure.
	function found<A>(read: Effect.Effect<Option.Option<A>, ApiClientError>) {
		return read.pipe(
			Effect.catch(failed),
			Effect.flatMap(Option.match({ onNone: () => failed({ reason: "status", status: 404 }), onSome: Effect.succeed })),
		);
	}
	const { token } = yield* found(tokens.read(`https://ghcr.io/token?service=ghcr.io&scope=repository:${repository}:pull`));
	function authorized(url: string) {
		return HttpClientRequest.get(url).pipe(HttpClientRequest.bearerToken(token), HttpClientRequest.accept(MANIFEST_TYPES));
	}
	const manifest = yield* found(manifests.read(authorized(`${base}/manifests/${tag}`)));
	const linux = manifest.manifests?.filter(({ platform }) => platform?.os === "linux");
	const entries =
		linux === undefined
			? [manifest]
			: yield* Effect.forEach(linux, ({ digest }) => found(manifests.read(authorized(`${base}/manifests/${digest}`))), { concurrency: "unbounded" });
	if (entries.length === 0) {
		return yield* refuse("No Linux image manifests found");
	}
	for (const entry of entries) {
		if (entry.config === undefined) {
			return yield* refuse("Image manifest has no config digest");
		}
		const { config } = yield* found(configs.read(authorized(`${base}/blobs/${entry.config.digest}`)));
		const entrypoint = JSON.stringify(config.Entrypoint);
		const cmd = JSON.stringify(config.Cmd);
		if (entrypoint !== JSON.stringify(postgresEntrypoint) || cmd !== JSON.stringify(postgresCmd)) {
			return yield* refuse(
				`Expected ENTRYPOINT ${JSON.stringify(postgresEntrypoint)} and CMD ${JSON.stringify(postgresCmd)}; received ENTRYPOINT ${entrypoint} and CMD ${cmd}. Revise the page-cache trim startup chain before deploying.`,
			);
		}
	}
});
