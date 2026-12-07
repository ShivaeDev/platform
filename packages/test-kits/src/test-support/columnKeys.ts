import { ConfigProvider, Effect, Layer, Predicate, Redacted, Schema } from "effect";
import { Aead, SecureRandom } from "effect/crypto";
import * as Base64 from "effect/encoding/Base64";
import { COLUMN_KEY_CONFIG, ColumnKey } from "@shivaedev/sql/ColumnKey.ts";
import { encrypted } from "@shivaedev/sql/encrypted.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { COLUMN_ENCRYPTION_TEST_KEY, columnKeyTestLayer } from "#sql/columnKeyTestLayer.ts";

export type Opener = "the story" | "a host started with COLUMN_ENCRYPTION_TEST_KEY" | "a host started with another key";

interface ColumnEngine {
	stored: Uint8Array;
}

const Token = encrypted(Schema.String);
const decoder = new TextDecoder();

// A host process reads COLUMN_ENCRYPTION_KEY from its environment, which a config provider stands in for here.
function hostLayer(key: string) {
	return ColumnKey.fromConfig.pipe(
		Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ [COLUMN_KEY_CONFIG]: key }))),
		Layer.merge(Aead.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto))),
	);
}

const layers: Record<Opener, Layer.Layer<ColumnKey | Aead.Aead | SecureRandom.SecureRandom>> = {
	"a host started with another key": hostLayer(Base64.encode(new TextEncoder().encode("another-column-encryption-key-32"))),
	"a host started with COLUMN_ENCRYPTION_TEST_KEY": hostLayer(COLUMN_ENCRYPTION_TEST_KEY),
	"the story": columnKeyTestLayer,
};

// encrypted() hands PostgreSQL a bytea parameter, whose value is the stored bytes.
function storedBytes(parameter: unknown) {
	return Predicate.hasProperty(parameter, "value") && parameter.value instanceof Uint8Array
		? Effect.succeed(parameter.value)
		: Effect.die(new Error("encrypted() did not seal to a bytea parameter"));
}

export const columnKeys = storyKit({
	create: (): ColumnEngine => ({ stored: new Uint8Array(0) }),
	name: "encrypted columns under the shared test key",
	stages: [],
	verbs: (engine, story) => ({
		opened: (opener: Opener) => {
			story.tell(`${opener} opens the stored column`);
			return Schema.decodeUnknownEffect(Token.schemas.select)(engine.stored).pipe(
				Effect.map(Redacted.value),
				Effect.catchTag("SchemaError", () => Effect.succeed("refused")),
				Effect.provide(layers[opener]),
			);
		},
		seals: (value: string) => {
			story.tell(`the story seals "${value}" into an encrypted column through columnKeyTestLayer`);
			return Schema.encodeEffect(Token.schemas.insert)(Redacted.make(value)).pipe(
				Effect.flatMap(storedBytes),
				Effect.flatMap((stored) =>
					Effect.sync(() => {
						engine.stored = stored;
					}),
				),
				Effect.orDie,
				Effect.provide(columnKeyTestLayer),
			);
		},
		storedText: () => Effect.succeed(decoder.decode(engine.stored)),
	}),
});
