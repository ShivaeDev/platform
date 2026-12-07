import { Context, Effect, Layer, type Redacted, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { makeReadClient, type ReadClient, type ReadClientFailure } from "@shivaedev/http/readClient.ts";
import { RailwayGraphqlError } from "#railway/GraphqlError.ts";

const Envelope = Schema.Struct({
	data: Schema.optionalKey(Schema.Unknown),
	errors: Schema.optionalKey(Schema.Array(Schema.Struct({ message: Schema.String }))),
});

export interface RailwayGraphqlOptions {
	readonly endpoint?: string;
	readonly token: Redacted.Redacted;
}

type Request = (query: string, variables: Record<string, unknown>) => Effect.Effect<unknown, RailwayGraphqlError>;

function failed(message: string) {
	return Effect.fail(new RailwayGraphqlError({ message: `Railway GraphQL failed: ${message}` }));
}

function answered({ data, errors = [] }: typeof Envelope.Type) {
	if (errors.length > 0) {
		return Effect.fail(new RailwayGraphqlError({ message: errors.map(({ message }) => message).join("; ") }));
	}
	return data === undefined ? failed("no data") : Effect.succeed(data);
}

function refused({ errorBody, reason, status }: ReadClientFailure<typeof Envelope.Type>) {
	const messages = errorBody?.errors?.map(({ message }) => message) ?? [];
	return failed([status === undefined ? reason : `HTTP ${status}`, ...messages].join(": "));
}

function requests(client: ReadClient<typeof Envelope.Type, never, typeof Envelope.Type>, endpoint: string, token: Redacted.Redacted): Request {
	return Effect.fnUntraced(function* (query, variables) {
		const request = yield* HttpClientRequest.post(endpoint)
			.pipe(HttpClientRequest.bearerToken(token), HttpClientRequest.bodyJson({ query, variables }))
			.pipe(Effect.catch(() => failed("the request body could not be encoded")));
		const envelope = yield* client.send(request).pipe(Effect.catch(refused));
		return yield* answered(envelope);
	});
}

export class RailwayGraphql extends Context.Service<RailwayGraphql, { readonly request: Request }>()("@shivaedev/deploy/RailwayGraphql") {
	static readonly layer = ({ endpoint = "https://backboard.railway.com/graphql/v2", token }: RailwayGraphqlOptions) =>
		Layer.effect(
			RailwayGraphql,
			Effect.map(
				makeReadClient({ bodyLimit: 1024 * 1024, errorSchema: Envelope, schema: Envelope, source: "railway", timeout: "30 seconds" }),
				(client) => ({
					request: requests(client, endpoint, token),
				}),
			),
		);
}
