import { Effect, Schema } from "effect";
import { GitHubGraphqlError } from "#errors.ts";
import { write } from "#github/write.ts";
import type { GitHubState } from "#initializeGitHub.ts";

const Envelope = Schema.Struct({
	data: Schema.optionalKey(Schema.Unknown),
	errors: Schema.optionalKey(Schema.Array(Schema.Struct({ message: Schema.String }))),
});

const decodeData = Effect.fnUntraced(function* <TSchema extends Schema.Constraint>(envelope: typeof Envelope.Type, schema: TSchema) {
	const errors = envelope.errors ?? [];
	if (errors.length > 0 && (envelope.data === undefined || envelope.data === null)) {
		return yield* new GitHubGraphqlError({ errors });
	}
	const data = yield* Schema.decodeUnknownEffect(schema)(envelope.data);
	return { data, errors };
});

export function graphql(state: GitHubState) {
	return Effect.fn("GitHub.graphql")(function* (query: string, variables: unknown) {
		const response = yield* write(state)("POST", "/graphql", { query, variables });
		const envelope = yield* response.decode(Envelope);
		return { decode: <TSchema extends Schema.Constraint>(schema: TSchema) => decodeData(envelope, schema) };
	});
}
