import { Option, Schema } from "effect";
import type { ApiClientError, ApiClientFailure } from "#apiClient.ts";

// Decoding reads the bounded excerpt rather than the body, so an error body never holds more than the excerpt.
export function errorBody<TError>(schema: Schema.ConstraintDecoder<TError> | undefined) {
	return {
		decode: (excerpt: string): Option.Option<TError> =>
			schema === undefined ? Option.none() : Schema.decodeUnknownOption(Schema.fromJsonString(schema))(excerpt),
		typed: (error: ApiClientError): error is ApiClientFailure<TError> =>
			error.errorBody === undefined || (schema !== undefined && Schema.is(schema)(error.errorBody)),
	};
}
