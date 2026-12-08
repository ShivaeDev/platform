import { NodeHttpClient } from "@effect/platform-node";
import { Config, Layer, Redacted } from "effect";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHub } from "#github/service.ts";
import { githubApp } from "#githubApp.ts";
import { APP_ID, PRIVATE_KEY } from "#test/appFixture.ts";

export function pooledApp(apiUrl: string) {
	return GitHub.layer.pipe(
		Layer.provide(githubApp(Config.succeed({ appId: APP_ID, installationId: 7, privateKey: Redacted.make(PRIVATE_KEY) }))),
		Layer.provide(Layer.mergeAll(NodeHttpClient.layerNodeHttpOptions({ keepAlive: true, maxSockets: 1 }), Layer.succeed(GitHubConfig)({ apiUrl }))),
	);
}
