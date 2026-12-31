import { Effect, Schema, Stream } from "effect";
import { AgUiSchema } from "effect/ai";
import { Sse } from "effect/encoding";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

export interface NoAnswer {
	readonly message: string;
}

// Effect's server says at least every 15 seconds that it is still there. A connection that a phone lost on its way often ends without a word.
const SILENCE = "45 seconds";
const UNREACHABLE = { message: "The answer did not arrive. Check your connection and try again." };
const REFUSED = { message: "The answer could not be written. Try again." };
const Refusal = Schema.Struct({ message: Schema.NonEmptyString });

function refusalOf(response: HttpClientResponse.HttpClientResponse) {
	return HttpClientResponse.schemaBodyJson(Refusal)(response).pipe(
		Effect.orElseSucceed(() => REFUSED),
		Effect.flatMap(Effect.fail),
	);
}

// What an agent says to a conversation, as it says it. `AgUiServer.layerHttp` of `effect/ai` serves such an address.
export function eventsFrom(path: string, input: AgUiSchema.RunAgentInput): Stream.Stream<AgUiSchema.Event, NoAnswer> {
	return Effect.suspend(() => HttpClient.execute(HttpClientRequest.bodyJsonUnsafe(HttpClientRequest.post(path), input))).pipe(
		Effect.mapError(() => UNREACHABLE),
		Effect.flatMap((response) => (response.status < 400 ? Effect.succeed(response) : refusalOf(response))),
		Effect.map((response) =>
			HttpClientResponse.stream(Effect.succeed(response)).pipe(
				Stream.timeoutOrElse({ duration: SILENCE, orElse: () => Stream.fail(UNREACHABLE) }),
				Stream.decodeText(),
				Stream.pipeThroughChannel(Sse.decodeDataSchema(AgUiSchema.Event)),
				Stream.map(({ data }) => data),
				Stream.mapError(() => UNREACHABLE),
			),
		),
		Stream.unwrap,
		Stream.provide(FetchHttpClient.layer),
	);
}
