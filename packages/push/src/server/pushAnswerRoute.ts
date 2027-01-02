import { DateTime, Effect, Layer, Option, Schema } from "effect";
import { Digest } from "effect/crypto";
import { HttpRouter, HttpServerRespondable, HttpServerResponse } from "effect/http";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import type { Answering, AnswerSchema, AnyAnswer } from "#server/answering.ts";
import { claimAnswer } from "#server/claimAnswer.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { ANSWER_PATH, AnswerReply, AnswerRequest } from "#wire.ts";

// One handler for each answer, by its tag. What it returns stands in the notification's place, and nothing takes the notification away.
export type AnswerHandlers<TAnswers extends AnswerSchema> = {
	readonly [TTag in keyof TAnswers["cases"]]: (
		answer: TAnswers["cases"][TTag]["Type"],
	) => Effect.Effect<AnswerReply | undefined, unknown, unknown> | Effect.Effect<void, unknown, unknown>;
};
export type HandledBy<THandlers> = {
	readonly [TTag in keyof THandlers]: THandlers[TTag] extends (answer: never) => infer THandled ? THandled : never;
}[keyof THandlers];

export type AnswerRouteNeeds<E, R> = Layer.Services<ReturnType<typeof pushAnswerRoute<E, R>>>;

const decodeAnswerRequest = Schema.decodeUnknownEffect(Schema.fromJsonString(AnswerRequest));
const encodeAnswerReply = Schema.encodeEffect(AnswerReply);
const gone = HttpServerResponse.empty({ status: 410 });

export function pushAnswerRoute<E, R>(
	{ pressed }: Answering,
	handlers: Readonly<Record<string, (answer: AnyAnswer) => Effect.Effect<AnswerReply | undefined, E, R>>>,
) {
	return Layer.unwrap(
		Effect.gen(function* () {
			const digest = yield* Digest.Digest;
			const reactivity = yield* Reactivity.Reactivity;
			const sql = yield* SqlClient.SqlClient;
			const take = Effect.fnUntraced(function* (request: AnswerRequest) {
				const claimed = yield* claimAnswer(request.answer, yield* DateTime.now);
				if (Option.isNone(claimed)) {
					return gone;
				}
				const { data, owner } = claimed.value;
				const answer = yield* pressed(data, request.button, request.text);
				const handle = Option.isNone(answer) ? undefined : handlers[answer.value._tag];
				if (Option.isNone(answer) || handle === undefined) {
					return gone;
				}
				const reply = yield* handle(answer.value).pipe(Effect.provideService(Identity, { id: owner }));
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
