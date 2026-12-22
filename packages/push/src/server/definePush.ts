import { DateTime, type Duration, Effect, Layer, Redacted, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { transact } from "@shivaedev/sql/transact.ts";
import { CollapseIdTooLong } from "#server/CollapseIdTooLong.ts";
import { deliver } from "#server/deliver.ts";
import { keyFingerprint } from "#server/keyFingerprint.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushTooLarge } from "#server/PushTooLarge.ts";
import { type Placeholder, payloadBytes } from "#server/payloads.ts";
import { type PushAnswer, pushAnswerRoute } from "#server/pushAnswerRoute.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { PushJobs, pushDeliveries } from "#server/pushDeliveries.ts";
import { seal, sealedLength, sealedPlaintext } from "#server/seal.ts";
import { type AnswerReply, PAYLOAD_LIMIT, type SealedMessage } from "#wire.ts";

type AnswerSchema = Schema.ConstraintCodec<unknown, unknown, never, never>;

export interface PushOptions<TAnswer extends AnswerSchema> {
	// Answers expire after a week unless the app gives them another lifetime.
	readonly answers?: { readonly lifetime?: Duration.Input; readonly schema: TAnswer };
	readonly placeholder: Placeholder;
}

export interface PushMessage<TData> {
	readonly actions?: { readonly data: TData; readonly set: string };
	readonly body: string;
	readonly collapseId?: string;
	// A message without its own lifetime lives as long as its answers when it has actions, and as the providers decide otherwise.
	readonly lifetime?: Duration.Input;
	readonly route?: `/${string}`;
	readonly title: string;
}

const ANSWER_TOKEN_BYTES = 32;
const COLLAPSE_ID_LIMIT = 64;

function utf8Bytes(text: string) {
	return new TextEncoder().encode(text).length;
}

function checkCollapseId(collapseId: string | undefined) {
	return collapseId === undefined || utf8Bytes(collapseId) <= COLLAPSE_ID_LIMIT
		? Effect.void
		: Effect.fail(new CollapseIdTooLong({ bytes: utf8Bytes(collapseId), limit: COLLAPSE_ID_LIMIT }));
}

function sealedMessageOf<TData>(id: string, message: PushMessage<TData>, answerToken: string | undefined): SealedMessage {
	return {
		b: message.body,
		i: id,
		t: message.title,
		...(message.route === undefined ? {} : { r: message.route }),
		...(message.collapseId === undefined ? {} : { k: message.collapseId }),
		...(message.actions === undefined || answerToken === undefined ? {} : { a: answerToken, c: message.actions.set }),
	};
}

export function definePush<TAnswer extends AnswerSchema = typeof Schema.Never>(options: PushOptions<TAnswer>) {
	const { placeholder } = options;
	const answerSchema = options.answers?.schema;
	const answerJson = answerSchema === undefined ? undefined : Schema.fromJsonString(answerSchema);
	const answerLifetime = options.answers?.lifetime ?? "7 days";
	const worker = pushDeliveries.handle((delivery) => deliver(placeholder, delivery));

	const send = Effect.fn("Push.send")(function* (owner: string, message: PushMessage<TAnswer["Type"]>) {
		yield* checkCollapseId(message.collapseId);
		const random = yield* SecureRandom.SecureRandom;
		const id = yield* random.uuidV4();
		const answerToken = message.actions === undefined ? undefined : Base64Url.encode(yield* random.randomBytes(ANSWER_TOKEN_BYTES));
		const plaintext = sealedPlaintext(sealedMessageOf(id, message, answerToken));
		const bytes = payloadBytes(sealedLength(plaintext.length), placeholder);
		if (bytes > PAYLOAD_LIMIT) {
			return yield* new PushTooLarge({ bytes, limit: PAYLOAD_LIMIT });
		}
		const devices = yield* (yield* PushDevices).ofOwner(owner);
		const answers = yield* PushAnswers;
		const jobs = yield* PushJobs;
		const now = yield* DateTime.now;
		const lifetime = message.lifetime ?? (message.actions === undefined ? undefined : answerLifetime);
		const expiresAt = lifetime === undefined ? {} : { expiresAt: DateTime.addDuration(now, lifetime) };
		yield* Effect.gen(function* () {
			yield* answers.prune(owner, now);
			if (message.actions !== undefined && answerToken !== undefined && devices.length > 0) {
				if (answerJson === undefined) {
					return yield* Effect.die("A push message carries actions only when definePush names the answers' schema");
				}
				const data = yield* Schema.encodeEffect(answerJson)(message.actions.data);
				yield* answers.create(answerToken, owner, data, DateTime.addDuration(now, answerLifetime));
			}
			for (const device of devices) {
				const key = Redacted.value(device.key);
				yield* jobs.enqueue(pushDeliveries, {
					...expiresAt,
					collapseId: message.collapseId ?? id,
					keyFingerprint: yield* keyFingerprint(key),
					owner,
					sealed: yield* seal(key, plaintext),
					token: Redacted.make(device.token),
				});
			}
		}).pipe(transact());
		return { devices: devices.length, id };
	});

	function answerRoute<E, R>(handle: (answer: PushAnswer<TAnswer["Type"]>) => Effect.Effect<AnswerReply | undefined, E, R>) {
		return pushAnswerRoute(answerJson, handle);
	}

	const storage = Layer.mergeAll(PushDevices.layer, PushAnswers.layer.pipe(Layer.provide(pushCrypto)));
	return {
		answerRoute,
		producerLayer: Layer.mergeAll(PushJobs.layer({ jobs: [pushDeliveries] }), storage, pushCrypto),
		send,
		worker,
		workerLayer: PushJobs.layer({ jobs: [worker] }).pipe(Layer.provide(PushDevices.layer), Layer.provide(pushCrypto)),
	};
}
