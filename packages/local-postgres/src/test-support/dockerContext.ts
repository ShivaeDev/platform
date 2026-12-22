import * as NodeServices from "@effect/platform-node/NodeServices";
import { ConfigProvider, Effect, FileSystem } from "effect";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { docker } from "#server/docker.ts";
import { dockerEnvironment } from "#server/dockerEnvironment.ts";
import { runCommand } from "#server/runCommand.ts";
import { environmentGate } from "#test/environmentGate.ts";

export const dockerContext = storyKit({
	clock: "test",
	*create() {
		const files = yield* FileSystem.FileSystem;
		const config = yield* files.makeTempDirectoryScoped({ prefix: "docker-context-story-" });
		const daemon = yield* fakeHttpService({
			routes: {
				info: { method: "GET", path: "/v1.47/info", reply: () => ({ body: { "ID": "the desktop's daemon" } }) },
				ping: { method: "HEAD", path: "/_ping", reply: () => ({ headers: { "API-Version": "1.47" } }) },
			},
		});
		const answered: { by?: string } = {};
		return { ...answered, daemon, options: { env: { "DOCKER_API_VERSION": "1.47", "DOCKER_CONFIG": config }, extendEnv: true } };
	},
	layer: NodeServices.layer,
	name: "Docker context",
	runIf: await environmentGate("the Docker CLI", "docker", ["--version"]),
	stages: ["context"],
	verbs: (engine, story) => ({
		answeredBy: () => Effect.sync(() => engine.by),
		asksDaemon: Effect.fn("DockerContext.asksDaemon")(function* () {
			story.tell("setup asks the Docker daemon who it is");
			const environment = yield* dockerEnvironment.pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({}))));
			engine.by = yield* docker(environment, ["info", "--format", "{{.ID}}"], engine.options);
		}),
	}),
});

export function activeContext(name: string) {
	return dockerContext.trait("context", `the developer switched Docker to the context ${name}`, function* ({ daemon, options }) {
		const host = daemon.url.replace("http:", "tcp:");
		yield* runCommand("docker", ["context", "create", name, "--docker", `host=${host}`], options);
		yield* runCommand("docker", ["context", "use", name], options);
	});
}
