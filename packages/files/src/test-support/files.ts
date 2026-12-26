import { type Config, ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { memoryFiles } from "@shivaedev/test-kits/files/memoryFiles.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { bucketFiles } from "#server/bucketFiles.ts";
import { Files } from "#server/Files.ts";
import { BUCKET, fakeBucket } from "#test/fakeBucket.ts";

interface Settings {
	secret: string;
	standIn: Layer.Layer<Files, Config.ConfigError> | undefined;
}

export const files = storyKit({
	clock: "test",
	*create() {
		const settings: Settings = { secret: BUCKET.SECRET_ACCESS_KEY, standIn: undefined };
		return { narrate: yield* fakeBucket, settings };
	},
	name: "an app that keeps files in a bucket",
	stages: ["given"],
	verbs: ({ narrate, settings }, story) => {
		narrate(story.tell);
		const live = Layer.suspend(
			() =>
				settings.standIn
				?? bucketFiles.pipe(
					Layer.provide(FetchHttpClient.layer),
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ ...BUCKET, "SECRET_ACCESS_KEY": settings.secret }))),
				),
		);
		function answered<A>(call: Effect.Effect<A, Effect.Error<ReturnType<typeof Files.Service.get>>, Files>) {
			return call.pipe(
				Effect.catchTags({
					ApiClientError: ({ reason, status }) => Effect.succeed(status === undefined ? reason : `${reason} ${status}`),
					FileNotFound: ({ name }) => Effect.succeed(`no file ${name}`),
				}),
				Effect.provide(live),
			);
		}
		return {
			get: (name: string) => {
				story.tell(`the app reads ${name}`);
				return answered(Effect.flatMap(Files, (service) => service.get(name)));
			},
			put: (name: string, bytes: Uint8Array) => {
				story.tell(`the app stores ${bytes.length} bytes as ${name}`);
				return answered(Effect.flatMap(Files, (service) => service.put(name, bytes)).pipe(Effect.as("stored")));
			},
		};
	},
});

export const secretOfAnotherBucket = files.trait("given", "the app has the secret of another bucket", ({ settings }) => {
	settings.secret = "tsec_other";
});

export const withStandIn = files.trait("given", "the app's stories use the stand-in for the bucket", ({ settings }) => {
	settings.standIn = memoryFiles();
});
