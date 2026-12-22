import { Effect, Fiber, Layer, Option } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { volume } from "railway/iac";
import { type FakeHttpHold, type FakeHttpReply, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes } from "@shivaedev/test-story/server/watchedClock.ts";
import { databaseService } from "#railway/databaseService.ts";

const IMAGE = "/v2/railwayapp-templates/postgres-ssl";
const WRAPPER = ["/usr/bin/tini", "-g", "--", "/usr/local/bin/wrapper.sh"];

interface Registry {
	cmd?: string[];
	entrypoint?: string[];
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
	clock: "test",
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
		return { ghcr, registry, server, silence: { hold: Option.none<FakeHttpHold>() } };
	},
	inspect: ({ server }) => ({ requests: server.requests.map(({ path, status }) => `${path} ${status}`) }),
	name: "Postgres definition",
	stages: ["registry"],
	verbs: ({ ghcr, server, silence }, story) => {
		let pending: Fiber.Fiber<string, unknown> | undefined;
		function define() {
			return databaseService("Postgres", {
				limits: { cpu: 1, memoryBytes: 536_870_912 },
				volume: {
					...volume("postgres-volume", { alerts: { usage: { "90": {} } }, allowOnlineResize: true, region: "europe-west4", "sizeMB": 5000 }),
					backupSchedules: ["DAILY"],
				},
			}).pipe(Effect.provide(ghcr));
		}
		function refusal(effect: ReturnType<typeof define>) {
			return effect.pipe(
				Effect.flip,
				Effect.map(({ message }) => message),
			);
		}
		return {
			defineDatabase: () => {
				story.tell("define the database after inspecting the registry image");
				return define();
			},
			definitionRefused: () => {
				story.tell("define the database after inspecting the registry image");
				return refusal(define());
			},
			registryGoesSilent: () =>
				Effect.gen(function* () {
					story.tell("the registry receives the next blob request and never answers it");
					silence.hold = Option.some(yield* server.hold("blob", { once: true }));
				}),
			requestTimeoutPasses: () =>
				Effect.gen(function* () {
					if (pending === undefined || Option.isNone(silence.hold)) {
						return yield* Effect.die("Silence the registry and start a definition before its timeout passes");
					}
					yield* silence.hold.value.waiting;
					story.tell("thirty seconds pass without an answer");
					return yield* passes("30 seconds", Fiber.join(pending));
				}),
			startDefinition: () =>
				Effect.gen(function* () {
					pending = yield* refusal(define()).pipe(Effect.forkScoped);
				}),
		};
	},
});

export const changedEntrypoint = postgres.trait("registry", "the arm64 image has a different entrypoint", ({ registry }) => {
	registry.entrypoint = ["/new-entrypoint"];
});
export const changedCmd = postgres.trait("registry", "the image has a different command", ({ registry }) => {
	registry.cmd = ["postgres"];
});
export const registryUnavailable = postgres.trait("registry", "the image registry returns HTTP 503", ({ registry }) => {
	registry.status = 503;
});
export const imageMissing = postgres.trait("registry", "the image registry answers HTTP 404", ({ registry }) => {
	registry.status = 404;
});
export const singleManifest = postgres.trait("registry", "the image has a single manifest", ({ registry }) => {
	registry.singleManifest = true;
});
