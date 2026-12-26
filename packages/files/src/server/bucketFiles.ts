import { Config, Effect, Layer, Option } from "effect";
import { Digest, Mac, SecureRandom } from "effect/crypto";
import { HttpClientRequest } from "effect/http";
import { makeApiClient } from "@shivaedev/http/apiClient.ts";
import { FileNotFound } from "#FileNotFound.ts";
import { Files } from "#server/Files.ts";
import { signature } from "#server/signature.ts";

const settings = Config.all({
	bucket: Config.String("BUCKET"),
	endpoint: Config.URL("ENDPOINT"),
	key: Config.all({ id: Config.String("ACCESS_KEY_ID"), region: Config.String("REGION"), secret: Config.Redacted("SECRET_ACCESS_KEY") }),
});

const webCrypto = Layer.merge(Digest.layerWebCrypto, Mac.layerWebCrypto).pipe(Layer.provide(SecureRandom.layerWebCrypto));

// The signature covers the path, and S3 also escapes the five characters that encodeURIComponent leaves alone.
function pathOf(name: string) {
	const escaped = encodeURIComponent(name).replaceAll(/[!'()*]/gu, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
	return `/${escaped.replaceAll("%2F", "/")}`;
}

export const bucketFiles = Layer.effect(
	Files,
	Effect.gen(function* () {
		const { bucket, endpoint, key } = yield* settings;
		const crypto = yield* Effect.context<Digest.Digest | Mac.Mac>();
		const host = `${bucket}.${endpoint.host}`;
		// The app stored every file itself, so reading one has no limit that storing it did not have.
		const client = yield* makeApiClient({ bodyLimit: Number.POSITIVE_INFINITY, source: "bucket" });
		const signed = Effect.fnUntraced(function* (method: "GET" | "PUT", name: string, body: Uint8Array) {
			const path = pathOf(name);
			const headers = yield* signature(key, { body, host, method, path });
			return HttpClientRequest.make(method)(`${endpoint.protocol}//${host}${path}`, { headers });
		}, Effect.provideContext(crypto));
		return Files.of({
			get: Effect.fn("Files.get")(function* (name) {
				const found = yield* client.readBytes(yield* signed("GET", name, new Uint8Array()));
				return Option.isSome(found) ? found.value : yield* new FileNotFound({ name });
			}),
			put: Effect.fn("Files.put")(function* (name, bytes) {
				yield* client.send(HttpClientRequest.bodyUint8Array(yield* signed("PUT", name, bytes), bytes));
			}),
		});
	}),
).pipe(Layer.provide(webCrypto));
