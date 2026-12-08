import { Option, Schema } from "effect";
import type { ApiClientError, ApiClientFailure } from "#apiClient.ts";

// Decoding reads the bounded, redacted excerpt rather than the body, so an error body never holds more than the excerpt.
export function errorBody<TError>(schema: Schema.ConstraintDecoder<TError> | undefined) {
	return {
		decode: schema === undefined ? () => Option.none<TError>() : Schema.decodeUnknownOption(Schema.fromJsonString(schema)),
		typed: (error: ApiClientError): error is ApiClientFailure<TError> =>
			error.errorBody === undefined || (schema !== undefined && Schema.is(schema)(error.errorBody)),
	};
}
