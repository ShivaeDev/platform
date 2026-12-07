import { ConfigProvider, Layer } from "effect";
import { Aead, SecureRandom } from "effect/crypto";
import { COLUMN_KEY_CONFIG, ColumnKey } from "@shivaedev/sql/ColumnKey.ts";

// 32 bytes in base64, so a story host started with COLUMN_ENCRYPTION_KEY set to it opens what the story sealed and the other way round.
export const COLUMN_ENCRYPTION_TEST_KEY = "c3RvcnktY29sdW1uLWVuY3J5cHRpb24ta2V5LTAwMzI=";

// The key goes through ColumnKey.fromConfig, so the constant is checked the way a deployed process checks its configuration.
export const columnKeyTestLayer = ColumnKey.fromConfig.pipe(
	Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ [COLUMN_KEY_CONFIG]: COLUMN_ENCRYPTION_TEST_KEY }))),
	Layer.merge(Aead.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto))),
);
