import { DateTime, Effect, Layer, Option, Schema } from "effect";
import { Digest } from "effect/crypto";
import { HttpRouter, HttpServerRespondable, HttpServerResponse } from "effect/http";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { claimAnswer } from "#server/claimAnswer.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { ANSWER_PATH, AnswerReply, AnswerRequest } from "#wire.ts";

export interface PushAnswer<TAnswer> {
	readonly answer: TAnswer;
	readonly owner: string;
	readonly text?: string;
}

const decodeAnswerRequest = Schema.decodeUnknownEffect(Schema.fromJsonString(AnswerRequest));
const encodeAnswerReply = Schema.encodeEffect(AnswerReply);

export function pushAnswerRoute<TAnswer, E, R>(
	answersJson: Schema.Codec<readonly { readonly a?: TAnswer }[], string> | undefined,
	handle: (answer: PushAnswer<TAnswer>) => Effect.Effect<AnswerReply | undefined, E, R>,
) {
	return Layer.unwrap(
		Effect.gen(function* () {
			const digest = yield* Digest.Digest;
			const sql = yield* SqlClient.SqlClient;
			const reactivity = yield* Reactivity.Reactivity;
			const take = Effect.fnUntraced(function* (request: AnswerRequest) {
				const claimed = yield* claimAnswer(request.answer, yield* DateTime.now);
				if (Option.isNone(claimed) || answersJson === undefined) {
					return HttpServerResponse.empty({ status: 410 });
				}
				const answers = yield* Schema.decodeEffect(answersJson)(claimed.value.data).pipe(Effect.orDie);
				const pressed = answers[request.button];
				if (pressed === undefined || !("a" in pressed)) {
					return HttpServerResponse.empty({ status: 410 });
				}
				const reply = yield* handle({
					answer: pressed.a,
					owner: claimed.value.owner,
					...(request.text === undefined ? {} : { text: request.text }),
				});
				return reply === undefined ? HttpServerResponse.empty({ status: 204 }) : yield* HttpServerResponse.json(yield* encodeAnswerReply(reply));
			});
			return HttpRouter.add(
				"POST",
				ANSWER_PATH,
				Effect.gen(function* () {
					const body = yield* readBoundedBody().pipe(
						Effect.map((bytes) => new TextDecoder().decode(bytes)),
						Effect.catchTag("RequestBodyTooLarge", (error) => HttpServerRespondable.toResponse(error)),
					);
					if (HttpServerResponse.isHttpServerResponse(body)) {
						return body;
					}
					const request = yield* decodeAnswerRequest(body).pipe(Effect.option);
					if (Option.isNone(request)) {
						return problemResponse(new BadRequest({ message: "The answer is not { answer, button }" }));
					}
					// The app's handler runs in the transaction that takes the answer, so a handler that fails leaves the answer to be tried again.
					return yield* take(request.value).pipe(
						transact(),
						Effect.provideService(Digest.Digest, digest),
						Effect.provideService(SqlClient.SqlClient, sql),
						Effect.provideService(Reactivity.Reactivity, reactivity),
					);
				}),
			);
		}),
	).pipe(Layer.provide(pushCrypto));
}
