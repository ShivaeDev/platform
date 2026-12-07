import { realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";

const StartCommand = Schema.Struct({ postgresCmd: Schema.Array(Schema.String), postgresEntrypoint: Schema.Array(Schema.String) });

// A generated app's Railway project checks its Postgres image on ghcr.io; this local registry serves the image the app's own deploy expects, so readouts never wait on the network.
export const imageRegistry = Effect.fnUntraced(function* (app: string) {
	const deploy = realpathSync(join(app, "node_modules", "@shivaedev", "deploy"));
	const { postgresCmd, postgresEntrypoint } = yield* Effect.promise(
		() => import(pathToFileURL(join(deploy, "src/railway/postgresStartCommand.ts")).href),
	).pipe(Effect.flatMap(Schema.decodeUnknownEffect(StartCommand)), Effect.orDie);
	const server = yield* fakeHttpService({
		routes: {
			blob: { path: "/v2/:owner/:image/blobs/:digest", reply: () => ({ body: { config: { Cmd: postgresCmd, Entrypoint: postgresEntrypoint } } }) },
			manifest: { path: "/v2/:owner/:image/manifests/:reference", reply: () => ({ body: { config: { digest: "image-config" } } }) },
			token: { path: "/token", reply: () => ({ body: { token: "anonymous-pull" } }) },
		},
	});
	return Layer.effect(
		HttpClient.HttpClient,
		Effect.map(HttpClient.HttpClient, (client) =>
			HttpClient.mapRequest(client, (request) => HttpClientRequest.setUrl(request, request.url.replace("https://ghcr.io", server.url))),
		),
	).pipe(Layer.provide(FetchHttpClient.layer));
});
