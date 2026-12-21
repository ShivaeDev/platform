import { Option, Schema } from "effect";
import type { ApiClientError, ApiClientFailure } from "#apiClient.ts";
import type { PathScrub } from "#privateExchange.ts";

const parsedJson = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));

// Decoding reads the bounded excerpt rather than the body, so an error body never holds more than the excerpt. A private client's
// excerpt is parsed and scrubbed before it is decoded, so the error body holds no path or id; one that no longer decodes is left out.
export function errorBody<TError>(schema: Schema.ConstraintDecoder<TError> | undefined) {
	return {
		decode: (excerpt: string, scrub: PathScrub | undefined): Option.Option<TError> => {
			if (schema === undefined) {
				return Option.none();
			}
			return scrub === undefined
				? Schema.decodeUnknownOption(Schema.fromJsonString(schema))(excerpt)
				: Option.flatMap(parsedJson(excerpt), (json) => Schema.decodeUnknownOption(schema)(scrub.value(json)));
		},
		typed: (error: ApiClientError): error is ApiClientFailure<TError> =>
			error.errorBody === undefined || (schema !== undefined && Schema.is(schema)(error.errorBody)),
	};
}
