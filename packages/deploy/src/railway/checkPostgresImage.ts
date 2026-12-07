import { Effect, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { makeReadClient, type ReadClientError } from "@shivaedev/http/readClient.ts";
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
const registry = { bodyLimit: 1024 * 1024, source: "ghcr", timeout: "30 seconds" } as const;

function registryFailure({ reason, status }: ReadClientError) {
	return status === undefined ? `Registry request failed: ${reason}` : `Registry request failed: HTTP ${status}`;
}

export const checkPostgresImage = Effect.fn("Railway.checkPostgresImage")(function* (image: string) {
	const [repository, tag] = image.replace("ghcr.io/", "").split(":");
	function refuse(reason: string) {
		return Effect.fail(new PostgresImageRefused({ image, reason }));
	}
	const tokens = yield* makeReadClient({ ...registry, schema: PullToken });
	const manifests = yield* makeReadClient({ ...registry, schema: Manifest });
	const configs = yield* makeReadClient({ ...registry, schema: ImageConfig });
	const base = `https://ghcr.io/v2/${repository}`;
	function failed(error: ReadClientError) {
		return refuse(registryFailure(error));
	}
	const { token } = yield* tokens.get(`https://ghcr.io/token?service=ghcr.io&scope=repository:${repository}:pull`).pipe(Effect.catch(failed));
	function authorized(url: string) {
		return HttpClientRequest.get(url).pipe(HttpClientRequest.bearerToken(token), HttpClientRequest.accept(MANIFEST_TYPES));
	}
	const manifest = yield* manifests.send(authorized(`${base}/manifests/${tag}`)).pipe(Effect.catch(failed));
	const linux = manifest.manifests?.filter(({ platform }) => platform?.os === "linux");
	const entries =
		linux === undefined
			? [manifest]
			: yield* Effect.forEach(linux, ({ digest }) => manifests.send(authorized(`${base}/manifests/${digest}`)), { concurrency: "unbounded" }).pipe(
					Effect.catch(failed),
				);
	if (entries.length === 0) {
		return yield* refuse("No Linux image manifests found");
	}
	for (const entry of entries) {
		if (entry.config === undefined) {
			return yield* refuse("Image manifest has no config digest");
		}
		const { config } = yield* configs.send(authorized(`${base}/blobs/${entry.config.digest}`)).pipe(Effect.catch(failed));
		const entrypoint = JSON.stringify(config.Entrypoint);
		const cmd = JSON.stringify(config.Cmd);
		if (entrypoint !== JSON.stringify(postgresEntrypoint) || cmd !== JSON.stringify(postgresCmd)) {
			return yield* refuse(
				`Expected ENTRYPOINT ${JSON.stringify(postgresEntrypoint)} and CMD ${JSON.stringify(postgresCmd)}; received ENTRYPOINT ${entrypoint} and CMD ${cmd}. Revise the page-cache trim startup chain before deploying.`,
			);
		}
	}
});
