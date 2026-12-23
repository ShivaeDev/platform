import { Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { volume } from "railway/iac";
import { type FakeHttpReply, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { databaseService } from "#railway/databaseService.ts";

const IMAGE = "/v2/railwayapp-templates/postgres-ssl";
const WRAPPER = ["/usr/bin/tini", "-g", "--", "/usr/local/bin/wrapper.sh"];

interface Registry {
	cmd?: string[] | undefined;
	entrypoint?: string[] | undefined;
	singleManifest?: boolean;
	status?: number;
}

function manifest(registry: Registry, reference: string): FakeHttpReply {
	if (reference !== "18" || registry.singleManifest) {
		return { body: { config: { digest: reference } } };
	}
	return {
		body: {
			manifests: [
				{ digest: "amd64", platform: { architecture: "amd64", os: "linux" } },
				{ digest: "arm64", platform: { architecture: "arm64", os: "linux" } },
				{ digest: "attestation", platform: { architecture: "unknown", os: "unknown" } },
			],
		},
	};
}

function blob(registry: Registry, digest: string): FakeHttpReply {
	return {
		body: {
			config: {
				Cmd: registry.cmd ?? ["postgres", "-p", "5432", "-c", "listen_addresses=*"],
				Entrypoint: digest === "arm64" ? (registry.entrypoint ?? WRAPPER) : WRAPPER,
			},
		},
	};
}

export const postgres = storyKit({
	*create() {
		const registry: Registry = {};
		function answer(reply: () => FakeHttpReply) {
			return () => (registry.status === undefined ? reply() : { body: "registry unavailable", status: registry.status });
		}
		const server = yield* fakeHttpService({
			routes: {
				blob: { path: `${IMAGE}/blobs/:digest`, reply: (request) => answer(() => blob(registry, request.params.digest ?? ""))() },
				manifest: { path: `${IMAGE}/manifests/:reference`, reply: (request) => answer(() => manifest(registry, request.params.reference ?? ""))() },
				token: { path: "/token", reply: answer(() => ({ body: { token: "anonymous-pull" } })) },
			},
		});
		const ghcr = Layer.effect(
			HttpClient.HttpClient,
			Effect.map(HttpClient.HttpClient, (client) =>
				HttpClient.mapRequest(client, (request) => HttpClientRequest.setUrl(request, request.url.replace("https://ghcr.io", server.url))),
			),
		).pipe(Layer.provide(FetchHttpClient.layer));
		return { ghcr, registry, server };
	},
	inspect: ({ server }) => ({ requests: server.requests.map(({ path, status }) => `${path} ${status}`) }),
	name: "Postgres definition",
	stages: ["registry"],
	verbs: ({ ghcr, registry }, story) => {
		function define() {
			return databaseService("Postgres", {
				limits: { cpu: 1, memoryBytes: 536_870_912 },
				region: "europe-west4",
				volume: {
					...volume("postgres-volume", { alerts: { usage: { "90": {} } }, "sizeMB": 5000 }),
					backupSchedules: ["DAILY"],
				},
			}).pipe(Effect.provide(ghcr));
		}
		return {
			defineDatabase: () => {
				story.tell("define the database after inspecting the registry image");
				return define();
			},
			definitionRefused: () => {
				story.tell("define the database after inspecting the registry image");
				return define().pipe(
					Effect.flip,
					Effect.map(({ message }) => message),
				);
			},
			imageStartsWith: ({ cmd, entrypoint }: Pick<Registry, "cmd" | "entrypoint">) => {
				story.tell(cmd === undefined ? "the arm64 image gets another entrypoint" : "the image gets another command");
				return Effect.sync(() => {
					registry.cmd = cmd;
					registry.entrypoint = entrypoint;
				});
			},
		};
	},
});

export const registryUnavailable = postgres.trait("registry", "the image registry returns HTTP 503", ({ registry }) => {
	registry.status = 503;
});
export const singleManifest = postgres.trait("registry", "the image has a single manifest", ({ registry }) => {
	registry.singleManifest = true;
});
