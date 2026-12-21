import { DateTime, type Duration, Effect, Layer, Option, Redacted, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushTooLarge } from "#server/PushTooLarge.ts";
import { PushTransport } from "#server/PushTransport.ts";
import { type Placeholder, payloadBytes } from "#server/payloads.ts";
import { type PushAnswer, pushAnswerRoute } from "#server/pushAnswerRoute.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { seal, sealedLength, sealedPlaintext } from "#server/seal.ts";
import { type AnswerReply, PAYLOAD_LIMIT, type SealedMessage } from "#wire.ts";

type AnswerSchema = Schema.ConstraintCodec<unknown, unknown, never, never>;

export interface PushOptions<TAnswer extends AnswerSchema> {
	// Answers expire after a week unless the app gives them another lifetime.
	readonly answers?: { readonly lifetime?: Duration.Input; readonly schema: TAnswer };
	readonly name: string;
	readonly placeholder: Placeholder;
}

export interface PushMessage<TData> {
	readonly actions?: { readonly data: TData; readonly set: string };
	readonly body: string;
	readonly collapseId?: string;
	readonly route?: `/${string}`;
	readonly title: string;
}

const Delivery = Schema.Struct({
	collapseId: Schema.optionalKey(Schema.String),
	sealed: Schema.String,
	token: Schema.Redacted(Schema.String),
});

const ANSWER_TOKEN_BYTES = 32;

export function definePush<TAnswer extends AnswerSchema = typeof Schema.Never>(options: PushOptions<TAnswer>) {
	const { name, placeholder } = options;
	const answerSchema = options.answers?.schema;
	const answerJson = answerSchema === undefined ? undefined : Schema.fromJsonString(answerSchema);
	const lifetime = options.answers?.lifetime ?? "7 days";
	const queue = defineQueue({ name, queue: { retryBackoff: true, retryDelay: 5, retryLimit: 5 }, schema: Delivery });
	const Jobs = makePgBoss(`@shivaedev/push/${name}`);

	const worker = queue.handle(({ collapseId, sealed, token }) =>
		Effect.gen(function* () {
			const devices = yield* PushDevices;
			const device = yield* devices.find(Redacted.value(token));
			if (Option.isNone(device)) {
				return;
			}
			const transport = yield* PushTransport;
			const outcome = yield* transport.deliver({ collapseId, device: device.value, placeholder, sealed });
			if (outcome === "gone") {
				yield* Effect.logInfo("The push provider no longer knows this device, so it is forgotten");
				yield* devices.forget(device.value.token);
			}
		}),
	);

	const send = Effect.fn("Push.send")(function* (owner: string, message: PushMessage<TAnswer["Type"]>) {
		const random = yield* SecureRandom.SecureRandom;
		const id = yield* random.uuidV4();
		const answerToken = message.actions === undefined ? undefined : Base64Url.encode(yield* random.randomBytes(ANSWER_TOKEN_BYTES));
		const sealedMessage: SealedMessage = {
			b: message.body,
			i: id,
			t: message.title,
			...(message.route === undefined ? {} : { r: message.route }),
			...(message.actions === undefined || answerToken === undefined ? {} : { a: answerToken, c: message.actions.set }),
		};
		const plaintext = sealedPlaintext(sealedMessage);
		const bytes = payloadBytes(sealedLength(plaintext.length), placeholder);
		if (bytes > PAYLOAD_LIMIT) {
			return yield* new PushTooLarge({ bytes, limit: PAYLOAD_LIMIT });
		}
		const devices = yield* (yield* PushDevices).ofOwner(owner);
		const answers = yield* PushAnswers;
		const jobs = yield* Jobs;
		const now = yield* DateTime.now;
		yield* Effect.gen(function* () {
			yield* answers.prune(owner, now);
			if (message.actions !== undefined && answerToken !== undefined && devices.length > 0) {
				if (answerJson === undefined) {
					return yield* Effect.die("A push message carries actions only when definePush names the answers' schema");
				}
				const data = yield* Schema.encodeEffect(answerJson)(message.actions.data);
				yield* answers.create(answerToken, owner, data, DateTime.addDuration(now, lifetime));
			}
			for (const device of devices) {
				const sealed = yield* seal(Redacted.value(device.key), plaintext);
				const collapse = message.collapseId === undefined ? {} : { collapseId: message.collapseId };
				yield* jobs.enqueue(queue, { ...collapse, sealed, token: Redacted.make(device.token) });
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
		Jobs,
		producerLayer: Layer.mergeAll(Jobs.layer({ jobs: [queue] }), storage, pushCrypto),
		queue,
		send,
		worker,
		workerLayer: Jobs.layer({ jobs: [worker] }).pipe(Layer.provide(PushDevices.layer)),
	};
}
